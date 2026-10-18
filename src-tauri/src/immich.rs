//! Ship saved XMP decisions back through the local Immicull companion.
//! Immich authentication stays in the user's browser.

use std::{collections::HashSet, path::Path, time::Duration};
use serde_json::{json, Value};
use tauri_plugin_opener::OpenerExt;

fn manifest(folder: &Path) -> Result<Value, String> {
    let text = std::fs::read_to_string(folder.join(".immicull.json")).map_err(|e| e.to_string())?;
    let value: Value = serde_json::from_str(&text).map_err(|e| e.to_string())?;
    let origin = value["origin"].as_str().ok_or("Restart the Immicull bridge to enable Ship for this album")?;
    let url = reqwest::Url::parse(origin).map_err(|e| e.to_string())?;
    if !matches!(url.scheme(), "https" | "http") || url.host_str().is_none()
        || !url.username().is_empty() || url.password().is_some() || url.path() != "/"
        || url.query().is_some() || url.fragment().is_some()
    {
        return Err("Invalid Immich origin in album manifest".into());
    }
    if !value["assets"].is_object() { return Err("Invalid Immich album mapping".into()); }
    Ok(value)
}

#[tauri::command]
pub fn immich_origin(folder: String) -> Option<String> {
    manifest(Path::new(&folder)).ok()?.get("origin")?.as_str().map(str::to_string)
}

fn saved_item(asset: &str, image: &Path) -> Result<Value, String> {
    let sidecar = crate::xmp::sidecar_path(image);
    if !sidecar.exists() { return Err("No saved XMP changes".into()); }
    let text = std::fs::read_to_string(sidecar).map_err(|e| e.to_string())?;
    let found = crate::sidecar::read(&text)?;
    if found.already_applied { return Err("XMP edits are already baked into this image".into()); }
    let probe = crate::raw::probe(image).map_err(|e| e.to_string())?;
    let color = crate::xmp::read_from(Some(&text), Some(&probe)).color.label().map(str::to_string);
    let crop = found.crop.map(|c| json!({"left": c.left, "top": c.top, "right": c.right, "bottom": c.bottom, "angle": c.angle}));
    Ok(json!({"assetId": asset, "name": image.file_name().unwrap_or_default().to_string_lossy(),
        "color": color, "crop": crop, "fileOrientation": crate::framing::known(probe.orientation),
        "orientation": found.orientation.unwrap_or(crate::framing::known(probe.orientation))}))
}

fn payload(folder: &Path, paths: &[String], mapping: &Value) -> Result<Value, String> {
    let selected: HashSet<_> = paths.iter().map(|p| Path::new(p)).collect();
    let folder = folder.canonicalize().map_err(|e| e.to_string())?;
    let mut items = Vec::new();
    for (asset, filename) in mapping["assets"].as_object().ok_or("Missing album mapping")? {
        let filename = filename.as_str().ok_or("Invalid photo filename")?;
        if Path::new(filename).file_name().and_then(|s| s.to_str()) != Some(filename) {
            return Err("Invalid photo filename in Immich mapping".into());
        }
        let image = folder.join(filename);
        if !selected.contains(image.as_path()) { continue; }
        let resolved = image.canonicalize().map_err(|e| e.to_string())?;
        if resolved.parent() != Some(folder.as_path()) { return Err("Photo is outside its Immich album".into()); }
        items.push(saved_item(asset, &image).unwrap_or_else(|error| json!({"assetId": asset, "name": filename, "error": error})));
    }
    if items.is_empty() { return Err("The selection contains no photos mapped to Immich".into()); }
    Ok(json!({"folder": folder, "items": items}))
}

async fn checked_json(response: reqwest::Response) -> Result<Value, String> {
    let status = response.status();
    let bytes = response.bytes().await.map_err(|e| e.to_string())?;
    let value: Value = serde_json::from_slice(&bytes).map_err(|e| e.to_string())?;
    if !status.is_success() { return Err(value["message"].as_str().unwrap_or("Immicull bridge rejected Ship").into()); }
    Ok(value)
}

#[tauri::command]
pub async fn immich_ship(handle: tauri::AppHandle, folder: String, paths: Vec<String>) -> Result<(), String> {
    let mapping = manifest(Path::new(&folder))?;
    let origin = mapping["origin"].as_str().ok_or("Missing Immich origin")?.to_string();
    let data = tauri::async_runtime::spawn_blocking(move || payload(Path::new(&folder), &paths, &mapping))
        .await.map_err(|e| e.to_string())??;
    let client = reqwest::Client::builder().timeout(Duration::from_secs(30))
        .redirect(reqwest::redirect::Policy::none()).build().map_err(|e| e.to_string())?;
    let health = checked_json(client.get("http://127.0.0.1:1421/health").header("Origin", &origin)
        .send().await.map_err(|_| "Start the Immicull bridge on this computer before shipping")?).await?;
    let token = health["token"].as_str().ok_or("Invalid bridge response")?;
    let request = checked_json(client.post("http://127.0.0.1:1421/ship").header("Origin", &origin)
        .bearer_auth(token).header("Content-Type", "application/json")
        .body(serde_json::to_vec(&data).map_err(|e| e.to_string())?).send().await.map_err(|e| e.to_string())?).await?;
    let id = request["id"].as_str().filter(|id| id.len() == 36 && id.chars().all(|c| c.is_ascii_hexdigit() || c == '-'))
        .ok_or("Invalid Ship request ID")?;
    handle.opener().open_url(format!("{origin}/cull?culltivateRequest={id}"), None::<&str>).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn translates_saved_xmp_and_preserves_sensor_coordinates() {
        let folder = std::env::temp_dir().join(format!("immich-ship-{}", std::process::id()));
        std::fs::create_dir_all(&folder).unwrap();
        let image = folder.join("photo.jpg");
        std::fs::write(&image, b"not-a-jpeg").unwrap();
        std::fs::write(folder.join("photo.xmp"), r#"<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:crs="http://ns.adobe.com/camera-raw-settings/1.0/" xmp:Label="Green" crs:CropLeft="0.1" crs:CropTop="0.2" crs:CropRight="0.9" crs:CropBottom="0.8" crs:HasCrop="True"/></rdf:RDF></x:xmpmeta>"#).unwrap();
        // Probe supports unknown files too; missing EXIF orientation is upright.
        let item = saved_item("asset", &image).unwrap();
        assert_eq!(item["color"], "Green");
        assert_eq!(item["crop"]["left"], 0.1);
        assert_eq!(item["crop"]["bottom"], 0.8);
        assert_eq!(item["fileOrientation"], 1);
        std::fs::remove_dir_all(folder).unwrap();
    }
}

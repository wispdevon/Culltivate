import { invoke } from "@tauri-apps/api/core";
import { api, inTauri } from "./api";

export function immichOrigin(folder: string): Promise<string | null> {
  return inTauri ? invoke("immich_origin", { folder }) : Promise.resolve(null);
}

export async function shipToImmich(folder: string, paths: string[]): Promise<void> {
  await api.flushMarks();
  await invoke("immich_ship", { folder, paths: [...new Set(paths)] });
}

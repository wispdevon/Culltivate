//! Local analysis-cache scaling benchmark. Uses generated records and disposable directories.
use culltivate_lib::ai::{
    store::{FaceRecord, Record, Store},
    FinderChoice, Rules,
};
use std::{collections::HashMap, fs, path::Path, time::Instant};

fn percentile(times: &mut [f64], fraction: f64) -> f64 {
    times.sort_by(f64::total_cmp);
    times[(times.len() as f64 * fraction).ceil() as usize - 1]
}

fn main() {
    let scratch =
        std::env::temp_dir().join(format!("culltivate-checkpoints-{}", std::process::id()));
    fs::create_dir(&scratch).unwrap();
    let face: FaceRecord = serde_json::from_value(serde_json::json!({
        "x": 0.21, "y": 0.14, "w": 0.14, "h": 0.18, "subject": true, "eyesShut": false,
        "lookingAway": false, "sharpness": 84.0, "eye": 0.31, "eyesRead": true, "state": "Eyes Open"
    }))
    .unwrap();
    for count in [1_000, 10_000] {
        for folders in [1, 4] {
            for run in 1..=5 {
                let dir = scratch.join(format!("{count}-{folders}-{run}"));
                let store = Store::new(dir.clone());
                let root = Path::new("/fixture");
                let mut pending = HashMap::new();
                let rules = Rules::Advanced;
                let finder = FinderChoice::Mode.resolve(rules);
                let epoch = store.checkpoint_epoch();
                let mut times = Vec::new();
                let mut bytes = 0;
                let paths: Vec<_> = (0..count)
                    .map(|i| {
                        let folder = if folders == 1 {
                            root.to_owned()
                        } else {
                            root.join(format!("source-{}", i % folders))
                        };
                        folder.join(format!("frame-{i:05}.jpg"))
                    })
                    .collect();
                for (i, path) in paths.iter().enumerate() {
                    pending.insert(
                        path.to_string_lossy().into_owned(),
                        (
                            "v1".into(),
                            Record {
                                faces: vec![face.clone(); 1 + i % 3],
                                score: Some(80.0),
                                focus: Some(0.84),
                                gaze: Some(0.93),
                                ..Record::default()
                            },
                        ),
                    );
                    if (i + 1) % 150 == 0 || i + 1 == count {
                        let start = Instant::now();
                        assert!(store.checkpoint(root, rules, finder, epoch, &pending));
                        times.push(start.elapsed().as_secs_f64() * 1_000.0);
                        pending.clear();
                        bytes = store.usage().0;
                    }
                }
                let start = Instant::now();
                let (restored, promotions) = store.load_scan(
                    root,
                    rules,
                    finder,
                    paths.iter().map(|p| (p.as_path(), "v1")),
                );
                let reopen = start.elapsed().as_secs_f64() * 1_000.0;
                assert_eq!(restored.len(), count);
                let start = Instant::now();
                assert!(promotions.is_empty());
                assert!(store.checkpoint(root, rules, finder, epoch, &promotions));
                let warm_write = start.elapsed().as_secs_f64() * 1_000.0;
                println!(
                    "{count},{folders},{run},{:.3},{:.3},{bytes},{reopen:.3},{warm_write:.3}",
                    percentile(&mut times, 0.5),
                    percentile(&mut times, 0.95)
                );
                fs::remove_dir_all(dir).unwrap();
            }
        }
    }
    fs::remove_dir(scratch).unwrap();
}

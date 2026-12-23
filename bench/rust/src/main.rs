use std::{hint::black_box, io::Read, time::Instant};

use ruzstd::{decoding::StreamingDecoder, encoding::CompressionLevel};
use serde_json::json;

struct Input {
    data: Vec<u8>,
    packed: Vec<u8>,
}

struct Codec {
    name: &'static str,
    encode: fn(&[u8], i32) -> Vec<u8>,
    decode: fn(&[u8], usize) -> Vec<u8>,
    levels: &'static [i32],
}

const CODECS: [Codec; 2] = [
    Codec {
        name: "zstd (C)",
        encode: |data, level| zstd::bulk::compress(data, level).unwrap(),
        decode: |data, size| zstd::bulk::decompress(data, size).unwrap(),
        levels: &[1, 3, 9],
    },
    Codec {
        name: "ruzstd",
        encode: |data, _| ruzstd::encoding::compress_to_vec(data, CompressionLevel::Fastest),
        decode: |data, size| {
            let mut out = Vec::with_capacity(size);
            StreamingDecoder::new(data).unwrap().read_to_end(&mut out).unwrap();
            out
        },
        levels: &[1],
    },
];

fn main() {
    let dir = std::env::args().nth(1).expect("data directory");
    let mut rows = Vec::new();
    for Codec { name, encode, decode, levels } in CODECS {
        for group in ["large", "small"] {
            let inputs = read(&format!("{dir}/{group}.bin"));
            for i in &inputs {
                assert!(decode(&i.packed, i.data.len()) == i.data, "{name} is wrong");
            }
            let ms = measure(|| {
                for i in &inputs {
                    black_box(decode(&i.packed, i.data.len()));
                }
            });
            rows.push(json!({ "library": name, "task": format!("decode {group}"), "ms": ms, "bytes": 0 }));
            for level in levels {
                let mut bytes = 0;
                for i in &inputs {
                    let output = encode(&i.data, *level);
                    bytes += output.len();
                    assert!(zstd::bulk::decompress(&output, i.data.len()).unwrap() == i.data, "{name} is wrong");
                }
                let ms = measure(|| {
                    for i in &inputs {
                        black_box(encode(&i.data, *level));
                    }
                });
                let task = format!("encode {group} {level}");
                rows.push(json!({ "library": name, "task": task, "ms": ms, "bytes": bytes }));
            }
        }
    }
    println!("{}", serde_json::to_string(&rows).unwrap());
}

fn read(path: &str) -> Vec<Input> {
    let file = std::fs::read(path).unwrap();
    let mut at = 0;
    let mut next = |n: usize| {
        at += n;
        file[at - n..at].to_vec()
    };
    let number = |part: Vec<u8>| u32::from_le_bytes(part.try_into().unwrap()) as usize;
    let count = number(next(4));
    let mut inputs = Vec::new();
    for _ in 0..count {
        let size = number(next(4));
        let length = number(next(4));
        inputs.push(Input { data: next(size), packed: next(length) });
    }
    inputs
}

fn measure(mut call: impl FnMut()) -> f64 {
    let start = Instant::now();
    while start.elapsed().as_millis() < 200 {
        call();
    }
    let mut samples = Vec::new();
    let mut total = 0.0;
    while samples.len() < 7 || (total < 400.0 && samples.len() < 1000) {
        let start = Instant::now();
        call();
        let ms = start.elapsed().as_secs_f64() * 1000.0;
        samples.push(ms);
        total += ms;
    }
    samples.sort_by(f64::total_cmp);
    samples[samples.len() / 2]
}

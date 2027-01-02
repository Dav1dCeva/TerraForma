#!/usr/bin/env bash
set -euo pipefail

cargo build --release --target wasm32-unknown-unknown --manifest-path wasm/Cargo.toml
wasm-bindgen --target web --out-dir wasm/pkg wasm/target/wasm32-unknown-unknown/release/terraforma_wasm.wasm

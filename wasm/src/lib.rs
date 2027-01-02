use wasm_bindgen::prelude::*;

/// Suma dos números enteros y devuelve el resultado.
#[wasm_bindgen]
pub fn add(a: i32, b: i32) -> i32 {
    a + b
}

/// Suma todos los valores del arreglo y devuelve el total.
#[wasm_bindgen]
pub fn sum_f32(data: &[f32]) -> f32 {
    let mut total = 0.0;
    for value in data {
        total += *value;
    }
    total
}

/// Multiplica cada valor del arreglo por `factor`, modificando el mismo arreglo.
#[wasm_bindgen]
pub fn scale_in_place(data: &mut [f32], factor: f32) {
    for value in data.iter_mut() {
        *value *= factor;
    }
}

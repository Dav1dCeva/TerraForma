# Simulador de planetas procedurales

Escribes una **semilla** y se genera un planeta único: placas tectónicas, cordilleras, erosión, vientos, lluvia, ríos y biomas. La misma semilla da siempre el mismo mundo.

Proyecto de aprendizaje y portafolio, de **nivel medio-alto**, gratis y pensado para una PC sin GPU dedicada.

## Resultado final esperado (en 4 semanas)

Una web pública en GitHub Pages donde cualquiera puede:

1. Escribir una semilla y generar un mundo en pocos segundos.
2. Ver el mundo por **capas** activables: placas, altura, temperatura, vientos, lluvia, ríos y biomas.
3. Explorarlo en **3D low-poly** con cámara libre, o verlo como mapa 2D.
4. **Compartir un link** con la semilla en la URL.
5. Elegir **calidad** baja, media o alta según su equipo.

Y yo me llevo: demo en vivo, README con GIFs, experiencia real en Rust + WebAssembly, algoritmos de geología y clima, Web Workers y Three.js, y un `docs/APRENDIZAJE.md` con todo lo que entendí.

## Stack

| Parte | Herramienta | Por qué |
|---|---|---|
| Lenguaje principal | TypeScript + Vite | Rápido de iterar, se comparte con un link |
| Cálculo pesado | Rust → WebAssembly | Erosión y tectónica son bucles enormes |
| Hilos | Web Workers | La página no se congela |
| 3D | Three.js (semana 4) | Estándar, liviano en low-poly |
| Despliegue | GitHub Pages | Gratis |

## Cómo se trabaja

1. Se toma **una tarea** en orden.
2. El agente la explica, la programa en pasos pequeños y me explica **cada cambio archivo por archivo** (ver `AGENTS.md`).
3. Guarda el resumen en `docs/APRENDIZAJE.md` y hace un commit.
4. Respondo sus preguntas de comprensión, pruebo y marco `[x]`.

Regla de oro: **primero TypeScript para entender, luego Rust para acelerar**, y siempre se mide la diferencia.

## Comandos

- `npm run dev`: levanta la web en modo desarrollo.
- `npm test`: ejecuta las pruebas.
- `npm run build`: compila TypeScript y empaqueta la web.
- `npm run build:wasm`: compila Rust a WASM y genera `wasm/pkg`. Hay que ejecutarlo tras clonar el repositorio, porque `wasm/pkg` no se sube a git.

## Semana 1: Base y terreno (TypeScript, mapa plano)

- [x] **0.1** Crear el proyecto (Vite + TypeScript) y mostrar un canvas.
- [x] **0.2** Generador pseudoaleatorio con semilla (`rng.ts`) y una prueba que compruebe que es determinista.
- [x] **0.3** Convertir un texto en semilla (función hash) y un campo de semilla en pantalla.
- [x] **0.4** Estructura de datos del mundo: mapas planos (`Float32Array`) con ancho y alto configurables.
- [x] **0.5** Utilidad de medición de tiempos (benchmark) para comparar TypeScript y Rust más adelante.
- [x] **1.1** Ruido de valor (value noise) dibujado en escala de grises.
- [x] **1.2** Ruido Simplex/Perlin y comparación visual con el anterior.
- [x] **1.3** fBm (varias octavas): montañas grandes y detalle fino.
- [x] **1.4** Dibujar el mapa de alturas con una paleta de colores.
- [x] **1.5** Nivel del mar: separar océano y tierra, y ajustar el porcentaje de tierra.
- [x] **1.6** Mover la generación a un Web Worker con indicador de progreso.

## Semana 2: Geología (placas, relieve y erosión)

- [x] **2.1** Dividir el mundo en placas (Voronoi con deformación por ruido).
- [x] **2.2** Propiedades de cada placa: tipo (continental u oceánica) y vector de movimiento. Capa visual de placas.
- [x] **2.3** Detectar bordes entre placas y clasificarlos (convergente, divergente, transformante).
- [x] **2.4** Altura base por tipo de placa y relieve en los bordes (cordilleras, fosas, dorsales).
- [x] **2.5** Mezclar el relieve tectónico con fBm para que se vea natural.
- [x] **2.6** Erosión térmica simple (los taludes muy empinados se desmoronan).
- [x] **2.7** Erosión hidráulica por gotas en TypeScript.
- [x] **2.8** Mini-fase Rust: instalar Rust y `cargo + wasm-bindgen-cli`, y llamar a un "hola mundo" WASM desde TypeScript.

Nota: `wasm-pack` fue archivado en 2025; usamos `cargo` + `wasm-bindgen-cli`.
- [ ] **2.9** Portar la erosión hidráulica a Rust/WASM.
- [ ] **2.10** Comparar TypeScript contra Rust con mediciones reales y anotar los resultados en `docs/APRENDIZAJE.md`.

## Semana 3: Clima e hidrología

- [ ] **3.1** Temperatura según latitud y altura.
- [ ] **3.2** Vientos globales simplificados (alisios y vientos del oeste).
- [ ] **3.3** Humedad: evaporación en el océano y transporte por el viento.
- [ ] **3.4** Sombra de lluvia: la lluvia cae al subir montañas y el otro lado se seca.
- [ ] **3.5** Acumulación de flujo y trazado de ríos.
- [ ] **3.6** Lagos (relleno de depresiones).
- [ ] **3.7** Biomas con el diagrama de Whittaker (temperatura x precipitación).
- [ ] **3.8** Portar a Rust lo que más tarde (humedad o flujo), solo si la medición lo justifica.

## Semana 4: Vista 3D, interfaz y publicación

- [ ] **4.1** Three.js: malla de terreno low-poly a partir del mapa de alturas.
- [ ] **4.2** Colores por bioma, agua y luz simple.
- [ ] **4.3** Cámara orbital y controles.
- [ ] **4.4** Interfaz con capas activables (placas, viento, lluvia, ríos, biomas).
- [ ] **4.5** Selector de calidad baja, media o alta.
- [ ] **4.6** Semilla en la URL y botón de compartir.
- [ ] **4.7** Despliegue automático en GitHub Pages.
- [ ] **4.8** README final con GIFs y capturas para el portafolio.
- [ ] **4.9** (Extra) Pasar de mapa plano a esfera.

## Estructura del proyecto

```
src/
  core/      rng.ts, hash.ts, noise.ts, fbm.ts, grid.ts, bench.ts
  world/     world.ts, terrain.ts          (más adelante: plates, erosion, climate, rivers, biomes)
  render/    map2d.ts, palette.ts          (más adelante: view3d.ts)
  workers/   generator.worker.ts, messages.ts
  main.ts
  style.css
wasm/        (semana 2) crate Rust que se compila a WASM; target/ y pkg/ no se suben
scripts/     build-wasm.sh: compila Rust y genera el paquete WASM
docs/
  APRENDIZAJE.md
AGENTS.md
README.md
```

## Ideas para después (si el mes va bien)

- Esfera completa en lugar de mapa plano.
- Estaciones del año y clima animado.
- Civilizaciones, idiomas y ciudades sobre el mundo ya generado.
- Exportar el mundo a imagen, modelo 3D o JSON.

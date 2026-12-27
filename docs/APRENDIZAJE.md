# Diario de aprendizaje

Aquí se guarda lo que voy entendiendo en cada tarea. El agente añade una sección por tarea con este formato:

```
## Tarea X.Y: nombre (fecha)

### Qué hicimos
### Archivos creados o modificados (uno por uno)
### Conceptos nuevos
### Decisiones y por qué
### Problemas que aparecieron y cómo se resolvieron
### Cómo probar que funciona
### Mis dudas pendientes
```

---

(Las tareas se irán añadiendo debajo.)

## Tarea 0.2: generador pseudoaleatorio con semilla (2026-12-22)

### Qué hicimos
Un generador con semilla (algoritmo mulberry32) y 3 pruebas automáticas.

### Archivos
- `src/core/rng.ts`: `createRng(seed)` devuelve una función; cada llamada da el siguiente número en [0, 1).
- `src/core/rng.test.ts`: misma semilla = misma secuencia; semillas distintas = distinta secuencia; valores en [0, 1).

### Conceptos nuevos
- Pseudoaleatorio: parece azar, pero la semilla decide toda la secuencia de antemano.
- Closure: `state` vive dentro de `createRng`; `next` lo recuerda entre llamadas y nadie más lo toca.
- El orden importa: si se piden los números en otro orden, el mundo cambia.

### Decisiones
Nunca usar `Math.random()`: rompería la reproducibilidad (mismo texto, mismo planeta).

## Tarea 0.3: hash de texto a semilla (2026-12-22)

### Qué hicimos
`hashString` convierte un texto en un número entero (FNV-1a de 32 bits) y un campo de semilla en la página.

### Archivos
- `src/core/hash.ts` y `src/core/hash.test.ts`.
- `index.html` (campo y botón), `src/style.css` y `src/main.ts` (texto -> hash -> generador -> píxeles).

### Conceptos nuevos
- Cada letra tiene un código numérico; el hash los mezcla en un solo número.
- El hash es determinista (no aleatorio): mismo texto, mismo número. Es una "licuadora con receta fija".
- Un cambio pequeño (D vs d) se propaga por todo el resultado: dos textos parecidos dan números muy distintos.

### Cómo probar
Escribir "David" y luego "mundo": la imagen cambia. Volver a "David": vuelve idéntica.

## Tarea 0.4: Grid y World (2026-12-22)

### Qué hicimos
Encerramos la fórmula `y * ancho + x` en una clase `Grid`, y creamos `World` para reunir los mapas.

### Archivos
- `src/core/grid.ts` (+ test): lista plana `Float32Array`, con `index`, `get`, `set`, `inBounds`.
- `src/world/world.ts`: el planeta (por ahora solo `elevation`).
- `src/render/map2d.ts`: `drawGrayscale`, el "pintor". Quien genera no pinta y quien pinta no genera.

### Conceptos nuevos
- Lista plana: menos RAM, más rápida, y se pasa a Rust/WASM sin copiar.
- `readonly`: la propiedad se asigna una vez y no se reemplaza. Protege que width/height/data sigan siendo coherentes. No impide escribir dentro de `data`.
- Un mapa de 1024x512 son 524.288 números = unos 2 MB.

## Tarea 0.5: cronómetro (benchmark) (2026-12-22)

### Qué hicimos
`measure` y `benchmark` para medir tiempos, y los tiempos de generar/dibujar en pantalla.

### Archivos
- `src/core/bench.ts` (+ test).
- `src/main.ts` y `index.html`: muestran "Generar: X ms · Dibujar: Y ms".

### Conceptos nuevos
- Calentamiento: la primera ejecución es más lenta por el JIT; no se cuenta.
- Mediana mejor que promedio: ignora los picos casuales (el promedio se deja arrastrar por ellos).
- Se usará para comparar TypeScript contra Rust en la semana 2.

### Cómo probar
`npm test`: 13 pruebas pasando.

## Tareas 1.1 a 1.3: ruido, Perlin y fBm (2026-12-27)

### Qué hicimos
Pasamos de estática a terreno: ruido de valor, ruido Perlin y fBm (varias octavas).

### Archivos
- `src/core/noise.ts` (+ test): `createValueNoise` y `createPerlinNoise`, con tabla de permutación compartida.
- `src/core/fbm.ts` (+ test): suma octavas de un ruido base.

### Conceptos nuevos
- Ruido de valor: números al azar en una cuadrícula de anclajes y suavizado entre ellos (smoothstep). Sin suavizar se ve cuadriculado.
- Perlin: cada anclaje guarda una dirección (flecha); el valor sale del producto punto. Las cimas caen entre anclajes, no sobre ellos, y se ve más orgánico. En los puntos exactos de la cuadrícula vale 0.
- fBm: octavas con frecuencia x lacunaridad y fuerza x persistencia. Más persistencia = terreno más rugoso. Se divide entre la suma de fuerzas para quedar en [0, 1].
- Aprendizaje: una prueba mal diseñada puede fallar aunque el código esté bien. El detalle fino se ve en la curvatura (segunda diferencia), no en la pendiente.

## Tareas 1.4 y 1.5: colores y nivel del mar (2026-12-27)

### Qué hicimos
Mapa a color con paletas y nivel del mar por porcentaje de tierra.

### Archivos
- `src/render/palette.ts` (+ test): paradas de color y tabla de 256 colores; paletas de agua y de tierra.
- `src/render/map2d.ts`: `drawTerrain` (agua bajo el mar, tierra sobre el mar).
- `src/core/grid.ts`: `normalize()` y `quantile()`.

### Conceptos nuevos
- Los mapas usan valores en [0, 1]: 0 lo más bajo, 1 lo más alto.
- Normalizar es estirar para usar todo el rango, no meter valores en el rango (el fBm se amontona en el medio).
- Tabla de colores precalculada: 256 cálculos en vez de uno por píxel.
- Cuantil: ordenar y elegir la posición. Para 35 % de tierra se pide el cuantil 0.65, porque cuenta desde abajo.
- El nivel del mar sale de los datos, por eso el porcentaje de tierra se cumple con cualquier semilla.

## Tarea 1.6: Web Worker (2026-12-27)

### Qué hicimos
Movimos la generación a un segundo hilo, con barra de progreso y cancelación.

### Archivos
- `src/world/terrain.ts` (+ test): `generateTerrain`, función pura y probable.
- `src/workers/generator.worker.ts` y `messages.ts`: el worker y el contrato de mensajes.
- `src/main.ts`: manda el pedido, muestra progreso y dibuja.

### Conceptos nuevos
- JavaScript tiene un hilo principal; un cálculo largo congela la página.
- Worker = otro hilo con su propia memoria; se habla por mensajes.
- Transferir un buffer lo mueve sin copiar (el worker pierde acceso a él).
- Cancelar = terminate() y descartar mensajes viejos.
- Se separa la lógica (probable) del envoltorio (worker).

## Tarea 0.1: proyecto Vite + TypeScript con canvas (2026-12-22)

### Qué hicimos
Creamos el proyecto con Vite y pintamos un degradado píxel a píxel en un canvas de 1024x512.

### Conceptos nuevos
- Un mapa 2D se guarda como lista plana: índice = y * ancho + x (en ImageData se multiplica por 4: R, G, B, A).
- Lista plana = menos RAM, más rápida y se pasa a Rust/WASM sin copiar.

### Cómo probar que funciona
npm run dev y abrir http://localhost:5173.

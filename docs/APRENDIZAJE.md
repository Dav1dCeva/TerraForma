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

## Tarea 2.1: Placas tectónicas con Voronoi (2027-01-01)

### Qué hicimos
Dividimos el mundo en placas tectónicas: se eligen varios centros al azar y cada celda del mapa pertenece a la placa cuyo centro está más cerca. Las fronteras se deforman con ruido Perlin para que no se vean como polígonos perfectos.

### Conceptos nuevos
- **Voronoi**: imagina varios postes de luz en un campo. Cada punto del campo pertenece al poste que más cerca le queda. Las líneas entre dos zonas son los puntos que están **a la misma distancia de dos centros** (la mediatriz entre ellos); por eso, sin deformar, los bordes son rectas.
- **Deformación con Perlin**: antes de preguntar "¿qué centro está más cerca?", desplazamos un poco cada punto con ruido. Es como mirar el campo a través de un vidrio ondulado: las fronteras rectas se vuelven orgánicas, pero siguen siendo continuas.
- **Generador propio para las placas (`seed ^ constante`)**: los centros y el ruido de deformación usan sus propios RNG derivados de la semilla. Si compartieran el RNG del terreno, agregar o quitar llamadas en una parte cambiaría los números de la otra y movería todo el mundo. Con semillas separadas, cada parte es independiente y reproducible: tocamos placas sin alterar el terreno, y al revés.

### Cómo probar que funciona
Cambiar la semilla: cambian los centros y las fronteras. Volver a la misma semilla: las placas salen idénticas. Con la vista "Vista: placas" se ven las regiones de un color distinto por placa.

## Tarea 2.2: Tipo y movimiento de las placas (2027-01-01)

### Qué hicimos
Cada placa ahora tiene un tipo (`continental` u `oceanic`), una velocidad (`vx`, `vy`) y se dibuja una flecha que indica hacia dónde se mueve. Añadimos la vista "Vista: placas por tipo" (arena = continental, azul = oceánica).

### Conceptos nuevos
- **Continental vs oceánica**: una placa continental es "tierra firme" (corteza gruesa y ligera) y una oceánica es "fondo marino" (más delgada y densa). Las usaremos más adelante para decidir dónde hay cordilleras o fosas.
- **El 40 %**: aproximadamente el 40 % de las placas son continentales, como repartir cartas y decir "las primeras cuatro son de tierra". Se redondea con `max(1, min(count - 1, round(count * 0.4)))` para que **siempre haya al menos una de cada tipo** (aunque haya solo 2 placas).
- **El vector velocidad**: `vx = cos(ángulo) * rapidez`, `vy = sin(ángulo) * rapidez`. Ejemplo: ángulo 40° y rapidez 0.8 → `vx = cos(40°) × 0.8 = 0.61`, `vy = sin(40°) × 0.8 = 0.51`. En el mapa la **y crece hacia abajo**, igual que en el canvas, así que un `vy` positivo mueve la flecha hacia abajo.
- **Tercer generador (`propsRng`)**: los tipos y las velocidades salen de `createRng(seed ^ 0x7f4a7c15)`. Al ser un generador aparte, las fronteras de la tarea 2.1 no cambian ni un píxel, y las propiedades se pueden reproducir por separado. Además se llama primero a tipos y luego a velocidades con el mismo `propsRng`: el orden es parte del determinismo.

### Cómo probar que funciona
- `npm test`: 50 pruebas pasando (incluye tipos, rapidez entre 0.3 y 1, determinismo y fronteras intactas).
- En la web, elegir "Vista: placas por tipo": colores arena/azul, flechas de movimiento y puntos blancos en los centros. Cambiar de vista no regenera el mundo.

## Tarea 2.3: Bordes entre placas (2027-01-01)

### Qué hicimos
Detectamos las celdas donde dos placas distintas se tocan y clasificamos cada borde como convergente (choque), divergente (separación) o transformante (deslizamiento). Guardamos el tipo y la fuerza (`|c|`) en dos mapas planos y los pintamos en la vista "Vista: bordes".

### Conceptos nuevos
- **Borde**: una celda está en un borde si ella o alguna de sus vecinas (derecha o abajo) pertenece a otra placa. Son las "costuras" entre dos regiones. Marcamos las dos celdas del par, porque el borde ocupa ambos lados.
- **Producto punto**: imagina dos flechas; el producto punto (`a·b = ax*bx + ay*by`) dice **cuánto de una flecha apunta en la dirección de la otra**. Si es positivo, van en el mismo sentido; si es negativo, en sentido contrario; si es 0, son perpendiculares. No es un choque literal, es una medida de alineación.
- **Dirección normal y tangente**: `n` es la flecha que va del centro de una placa al de la otra (perpendicular al borde ideal). `t` es su perpendicular, la dirección en la que las placas "resbalarían" de lado.
- **Por qué la diferencia de velocidades**: lo que importa no es cómo se mueve cada placa respecto al mapa, sino **cómo se mueven una respecto a la otra**. Si ambas se mueven juntas a la misma velocidad, no hay choque ni separación: es como dos autos que van a la misma velocidad en carriles vecinos. Por eso usamos `rel = velocidad(A) - velocidad(B)`.
- **Los tres tipos**:
  - `c > 0` y `|c| >= |s|` → **convergente** (se acercan y chocan; se formarán montañas/fosas).
  - `c < 0` y `|c| >= |s|` → **divergente** (se separan; se formarán dorsales).
  - en otro caso → **transformante** (se deslizan de lado; como fallas como San Andrés).
  - `strength = |c|` guarda la fuerza del choque/separación para usarla en la 2.4.
- **Ejemplo numérico**: A en (0,0) se mueve a `(0.5, 0)` y B en (10,0) se mueve a `(-0.5, 0)`. `n = (1, 0)` (de A hacia B). `rel = (0.5,0) - (-0.5,0) = (1, 0)`. `c = rel·n = 1` (positivo: A va hacia B) y `s = rel·t = 0` (no resbala). Como `|c| >= |s|`, es **convergente** (choque). Si cambiamos los signos, `c = -1` → divergente. Si A va `(0, 0.6)` y B `(0, -0.6)`, `c = 0` y `s = 1.2` → transformante.

### Decisiones y detalles
- Sin envolver los bordes del mapa: en `x = width-1` y `y = height-1` no se compara con el lado opuesto.
- Si una celda participa en dos pares (p. ej. una esquina donde se tocan tres placas), gana el par de mayor `strength`.
- Si dos centros coinciden (distancia 0), no dividimos entre 0: se trata como transformante con fuerza 0.
- El worker envía `types` y `strength` como dos `Float32Array` más y se transfieren (no se copian), junto a elevación e ids.

### Cómo probar que funciona
- `npm test`: 57 pruebas pasando; las de `boundaries.test.ts` usan un mapa 8x4 con dos placas y comprueban convergente, divergente, transformante, misma velocidad, solo las columnas 3 y 4, y determinismo.
- En la web, elegir "Vista: bordes": líneas rojas (convergente), cian (divergente) y amarillas (transformante) sobre el mapa de tipos. Las estadísticas muestran el conteo por tipo.

## Tarea 2.4: Altura base y relieve en los bordes (2027-01-01)

### Qué hicimos
Creamos el mapa `tectonics`: cada placa parte de una altura según su tipo (continental 0.55, oceánica 0.25) y cerca de los bordes se suma o resta relieve según el tipo de borde y los tipos de las dos placas. Ese relieve se desvanece con la distancia y se aplica solo a celdas de la misma placa. Añadimos la vista "Vista: tectónica" y un nivel del mar tectónico calculado con el mismo cuantil que el terreno (mismo `landPercent`). La elevación del terreno (`world.elevation`) no cambia.

### Conceptos nuevos
- **Altura base**: cada placa tiene una altura inicial, como una mesa de madera (continental, más alta y gruesa) frente a una mesa de vidrio (oceánica, más baja y densa). Todo lo demás son "montículos" que se añaden encima o se restan cerca de los bordes.
- **Tabla de relieves** (factor según borde y tipo de placa P vista desde su lado):
  - **Convergente** (se acercan):
    - P continental, Q continental → **+0.45** (cordillera por choque de continentes, como el Himalaya).
    - P continental, Q oceánica → **+0.35** (cordillera costera, como los Andes).
    - P oceánica, Q continental → **−0.20** (fosa marina, como la de Perú-Chile).
    - P oceánica, Q oceánica → **+0.20** (arco de islas, como Japón).
  - **Divergente** (se separan):
    - P continental → **−0.15** (rift continental, como el valle del Rift).
    - P oceánica → **+0.10** (dorsal oceánica, como la dorsal Atlántica).
  - **Transformante**: **0** (se deslizan de lado, la altura no cambia).
- **Intensidad y amplitud**: `intensidad = min(1, strength / 1.5)` convierte la fuerza del borde en un valor de 0 a 1; `amplitud = factor × intensidad`. Un borde más fuerte hace un relieve más marcado.
- **Caída con la distancia**: la amplitud se multiplica por `(1 - d/R)^2`, donde `d` es la distancia euclidiana al borde y `R` el radio de influencia (por defecto `round(0.07 * min(ancho, alto))`). Es como una loma: en la cima tiene toda la altura y va bajando cada vez más suave hasta desaparecer. Ejemplo con `R = 36` y aporte `0.45`:
  - `d = 0` → `0.45 × 1² = 0.45`
  - `d = 18` → `0.45 × (1 − 0.5)² = 0.45 × 0.25 = 0.1125` (≈ 0.11)
  - `d >= 36` → `0`
- **Por qué solo a la misma placa**: cada lado del borde recibe su propia regla. En un choque continente-océano el lado continental sube (+0.35) y el oceánico baja (−0.20). Si el relieve cruzara a la otra placa, se mezclarían efectos opuestos y la fosa podría "levantar" el continente o al revés. Preguntamos primero a qué placa pertenece cada celda y solo estampamos si coincide con la placa P del borde.
- Si varias celdas de borde afectan a una misma celda, nos quedamos con la contribución de **mayor valor absoluto**, para que gane el efecto más fuerte (una cordillera no se borra con un aporte pequeño).

### Decisiones y detalles
- El nivel del mar tectónico usa `quantile(1 - landPercent / 100)` directamente sobre `tectonics` (sin normalizar), porque sus alturas (0.25, 0.55) ya están en [0, 1] y tienen significado absoluto.
- El cálculo evita la raíz cuadrada dentro del bucle interno: compara `dx² + dy²` con `R²` y solo calcula `sqrt` cuando la celda está dentro del círculo.
- El worker envía `tectonics` (transferido) y `tectonicSeaLevel` (número) dentro del mensaje `done`.
- Para encontrar la placa vecina Q se revisan los 4 vecinos en orden derecha, izquierda, abajo, arriba y se toma el primero con id distinto.

### Cómo probar que funciona
- `npm test`: 64 pruebas pasando; `tectonics.test.ts` arma un mapa 32x8 y prueba base sin bordes, choque cont-cont, choque cont-oceánica (cordillera + fosa), transformante, caída con la distancia, rango [0,1] y determinismo.
- En la web, elegir "Vista: tectónica": se ven manchas altas continentales, cuencas oceánicas y cordilleras/fosas en los bordes.

## Tarea 2.5: Mezcla de tectónica y ruido (2027-01-01)

### Qué hicimos
Combinamos el mapa tectónico (que sabe de continentes y bordes, pero es plano y "cuadrado") con el ruido fBm (que tiene detalle orgánico, pero no sabe dónde hay continentes) usando un peso configurable `tectonicWeight` entre 0 y 1. Por defecto se usa 0.7 (70 % tectónica, 30 % ruido). La mezcla se normaliza y sobre ella se calcula el nivel del mar por cuantil, igual que antes.

### Conceptos nuevos
- **Por qué hace falta**: la tectónica es como un mapa de bloques de plastilina: marca bien qué zona es continente y cuál océano, pero es lisa y aburrida (todo un continente a 0.55 exacto). El ruido es como una textura orgánica, pero si se usa solo no sabe de placas: puede poner una montaña en mitad del océano. Juntos, uno pone la "estructura" y el otro el "detalle".
- **Fórmula de mezcla**: `elevación = w × tectónica + (1 − w) × ruido`. `w` es el peso de la tectónica (`tectonicWeight`). Si `w = 0.7`, 70 % tectónica y 30 % ruido.
- **Ejemplo numérico** (con `w = 0.7`):
  - Continental (0.55) con ruido bajo (0.20): `0.7 × 0.55 + 0.3 × 0.20 = 0.385 + 0.06 = 0.445`.
  - Oceánico (0.25) con ruido alto (0.90): `0.7 × 0.25 + 0.3 × 0.90 = 0.175 + 0.27 = 0.445`.
  - ¡Quedan a la misma altura! Ese es el truco: donde el ruido es muy alto en el océano nace una **isla** o un continente, y donde el ruido es muy bajo en tierra aparecen mares interiores/hundimientos. La mezcla rompe la línea recta entre 0.25 y 0.55 y hace costas naturales.
- **Qué pasa con peso 0**: la tectónica se multiplica por 0 y queda solo el ruido normalizado, es decir, el terreno exacto de la tarea 2.4 (misma elevación y mismo nivel del mar). Sirve como prueba de seguridad de que la mezcla no rompió lo anterior.
- **Qué pasa con peso 1**: queda solo la tectónica, sin detalle de ruido; se ven los bloques planos con sus bordes, pero se pierde la naturalidad.
- **Por qué se normaliza de nuevo antes del nivel del mar**: la media ponderada de dos valores en [0,1] suele quedarse en un rango más estrecho (no llega ni a 0 ni a 1). Si no normalizáramos, la paleta y el cuantil estarían comprimidos y el porcentaje de tierra no se cumpliría bien. Normalizar es "estirar" el rango a [0,1] para aprovecharlo entero. Después se calcula `seaLevel = quantile(1 − landPercent/100)` sobre esa elevación mezclada.
- **Validación**: `tectonicWeight` debe ser un número finito entre 0 y 1; si no, se lanza `RangeError`.

### Decisiones y detalles
- El ruido fBm se guarda en un `Grid` local `noise`, normalizado; las placas, bordes y tectónica usan exactamente los mismos generadores que en la 2.4.
- En la web aparece el campo "Tectónica %" (0 a 100, por defecto 70). Se redondea y limita a 0–100; si no es número se usa 70. Cambiarlo regenera el mundo como Octavas o Tierra %.
- El progreso se sigue emitiendo durante el bucle de ruido, con fracciones crecientes y menores que 1 (la prueba existente lo verifica).

### Cómo probar que funciona
- `npm test`: 68 pruebas pasando; las nuevas comprueban que con peso 0 cambiar `plateCount` no cambia la elevación y con 0.7 sí, el porcentaje de tierra con 0.7, el rango [0,1], validación y determinismo con 0 y 1.
- En la web: con "Tectónica %" en 0 se ve el terreno antiguo de la 2.4; en 70 se ven continentes con costas naturales y relieve; en 100 solo los bloques tectónicos.

## Tarea 2.6: Erosión térmica (2027-01-01)

### Qué hicimos
Simulamos derrumbes en las pendientes demasiado empinadas. Después de mezclar tectónica y ruido y normalizar, corremos `thermalErosion` un número configurable de iteraciones (por defecto 20), normalizamos otra vez (porque la erosión recorta las cimas) y recién entonces calculamos el nivel del mar. Añadimos el campo "Erosión" (0 a 200) en la página.

### Conceptos nuevos
- **Analogía de la pila de arena**: si apilas arena en un solo punto, los granos ruedan hacia abajo hasta que la pendiente deja de ser demasiado empinada. En el mapa pasa igual: si una celda es más alta que una vecina en más de un cierto límite, parte del material "rueda" hacia las celdas más bajas que la rodean.
- **El talud (`TALUS = 0.01`)**: es la diferencia máxima de altura entre celdas vecinas que se considera estable. Si `diferencia > talus`, hay derrumbe; el "exceso" es `diferencia - talus`, o sea, lo que sobra por encima del límite.
- **Ejemplo numérico**: dos celdas `[9, 1]`, con `talus = 2` y `strength = 0.5`. La diferencia es `8 > 2`, sobra `6`. Se mueve `total = 0.5 × (8 − 2) = 3`. La celda alta pierde 3 y la baja gana 3: queda `[6, 4]`. La nueva diferencia es 2, justo el talud, así que ya no se derrumba más.
- **Reparto entre varios receptores**: si una celda tiene varias vecinas más bajas, se reparte el material de forma proporcional al exceso de cada una (`exceso / sumaExcesos`), así las más hundidas reciben más.
- **Por qué doble búfer (sin dirección preferida)**: si moviéramos el material al instante celda por celda, la primera esquina que recorre el bucle siempre se beneficiaría más y el resultado dependería del orden de recorrido (se verían "direcciones preferidas"). En vez de eso, cada iteración lee las alturas originales, anota todos los cambios en un `delta` separado y al final suma `delta` a todas las alturas. Es como planear todos los movimientos en papel antes de mover nada.
- **Por qué se conserva la masa**: todo lo que pierde una celda lo ganan sus vecinas (lo que se resta de `delta[i]` se reparte íntegro entre los receptores, sumando exactamente `1`). La suma total de alturas queda casi igual; la pequeña diferencia es solo el redondeo de `Float32`.
- **Convergencia**: repetir iteraciones va bajando las pendientes hasta que casi todas quedan cerca del talud. La prueba del pico usa 500 iteraciones con `talus = 0.1` y exige que la pendiente máxima quede a menos de `0.01` del talud.
- **Progreso**: el ruido ocupa el tramo 0–0.7 y la erosión el tramo 0.7–0.95, así la barra de progreso siempre sube y nunca llega a 1.

### Decisiones y detalles
- `thermalErosion` valida `iterations` entero ≥ 0, `talus > 0` y `strength` en [0,1]; con `iterations = 0` no toca nada. Recibe un callback opcional de progreso que se llama una vez por iteración.
- En `terrain.ts` la segunda normalización solo se hace si `erosionIterations > 0`; con 0 el resultado es idéntico al de la tarea 2.5.
- `erosionIterations` debe ser entero entre 0 y 200; si no, `RangeError`. En la web se redondea y limita; si el campo no es número se usa 20.

### Cómo probar que funciona
- `npm test`: 75 pruebas pasando; `erosion.test.ts` revisa conservación de masa, pico que baja y se extiende, pendiente máxima cerca del talud, plano/rampa intactos, iteraciones 0, determinismo y argumentos inválidos.
- En la web: con "Erosión" en 0 se ve el terreno de la 2.5; con 20 las cimas y bordes abruptos se suavizan un poco.

## Tarea 2.7: Erosión hidráulica con gotas (2027-01-02)

### Qué hicimos
Simulamos gotas de lluvia que ruedan por el mapa, arrancan sedimento en las pendientes y lo depositan cuando pierden velocidad o capacidad de carga. La función `hydraulicErosion(grid, drops, seed, onProgress?)` está en `src/world/erosion.ts`; se ejecuta antes de la erosión térmica para que el agua abra primero los cauces y los derrumbes terminen de suavizar lo que quede demasiado empinado. Añadimos el campo "Gotas (miles)" en la web: por defecto 100 (100 000 gotas), rango 0 a 500 (hasta 500 000 gotas).

### Conceptos nuevos
- **Analogía**: una gota de agua es una canica que baja por una ladera de arena. Si la pendiente es fuerte, la canica gana velocidad y puede llevar más arena; si llega a una zona plana, frena y suelta la arena que cargaba. Si sube, también suelta material.
- **Capacidad de carga**: `capacidad = max(-deltaH, MIN_SLOPE) × speed × water × CAPACITY_FACTOR`. Cuanto más baja la altura en el paso (`-deltaH`) y más rápido o con más agua va la gota, más sedimento puede llevar.
- **Erosión y depósito**:
  - Si `sedimento > capacidad` o la gota sube (`deltaH > 0`), deposita. Al subir suelta `min(deltaH, sedimento)`; por exceso de carga suelta `(sedimento - capacidad) × DEPOSIT_RATE`.
  - Si no, erosiona `min((capacidad - sedimento) × ERODE_RATE, -deltaH)`.
- **Ejemplo numérico con las constantes finales** (`CAPACITY_FACTOR = 1`): si la altura baja de 0.50 a 0.48 (`ΔH = -0.02`), la capacidad es `0.02 × 1 × 1 × 1 = 0.02` y, sin sedimento, erosiona `min((0.02 - 0) × 0.3, 0.02) = 0.006`. Si lleva sedimento 0.05 y la capacidad es 0.03, deposita `(0.05 - 0.03) × 0.3 = 0.006`.
- **Inercia y dirección**: la dirección se mezcla con la anterior (`INERTIA = 0.05`) para que la gota no zigzaguee de golpe; si la pendiente es completamente plana, elige un ángulo aleatorio con el RNG con semilla.
- **Pincel de erosión**: al erosionar no se resta todo de una sola celda, sino de un disco de radio `BRUSH_RADIUS = 3` repartido en forma de cono (peso `1 - distancia / radio`). Así se forman cauces suaves y no agujeros de una celda. Los pesos del disco se precalculan una vez y suman 1; cerca de los bordes se renormalizan solo los vecinos válidos para no crear ni destruir masa.
- **Gotas que salen del mapa**: se descarta su sedimento; es la única pérdida de masa permitida por el algoritmo. Las que terminan dentro (por vida máxima o velocidad casi cero) depositan lo que llevan.

### Decisiones y detalles
- Constantes finales: `INERTIA = 0.05`, `CAPACITY_FACTOR = 1`, `MIN_SLOPE = 0.01`, `ERODE_RATE = 0.3`, `DEPOSIT_RATE = 0.3`, `EVAPORATION = 0.01`, `GRAVITY = 4`, `MAX_LIFETIME = 30`, `BRUSH_RADIUS = 3`.
- Ajustamos `CAPACITY_FACTOR` de 4 a 1 después de medir: con 4, un acantilado de placa muy alto permite erosionar de golpe casi toda la caída y genera picos de cambio de hasta 0.76; con 1 el máximo baja a 0.35 y el efecto sigue siendo visible. Es como ponerle un límite más razonable a la arena que puede cargar una gota.
- `rainDrops` debe ser entero entre 0 y 1 000 000; con 0 la función no toca nada y el terreno es idéntico al de la 2.6. `seed` debe ser finito; las gotas usan `createRng(seed ^ 0x3a9d5c27)`.
- El orden del pipeline es: mezcla → normalizar → `hydraulicErosion` → `thermalErosion` → normalizar si `rainDrops > 0 || erosionIterations > 0` → nivel del mar por cuantil.
- Progreso: ruido 0–0.5, hidráulica 0.5–0.8, térmica 0.8–0.95. El callback de hidráulica se llama cada 1000 gotas o en la última.
- Validación en `terrain.ts`: `rainDrops` fuera de rango lanza `RangeError`; en la web se redondea y limita entre 0 y 500 mil, y si el campo está vacío o no es número se usa 100 mil.

### Cómo probar que funciona
- `npm test`: 82 pruebas pasando; `erosion.test.ts` añade determinismo, 0 gotas no cambia, una cima de cono baja sin NaN, conservación de masa con tolerancia del 2 % de la suma total (2000 gotas) y argumentos inválidos; `terrain.test.ts` comprueba que `rainDrops` 0 y 2000 cambian la elevación, que con 2000 se cumple el porcentaje de tierra y el rango [0,1], y que los valores inválidos lanzan `RangeError`.
- Medición con la configuración "David" (1024x512, 100 000 gotas): 751.74 ms en la prueba de Node/Vitest; cambio medio absoluto 0.002725, máximo 0.347157 y 70.67 % de celdas cambian más de 0.001. El resultado final mantiene 35.00 % de tierra, sin NaN ni valores fuera de [0,1], con `seaLevel = 0.6615642`.
- Seguridad de la tarea anterior: con `rainDrops = 0` los checksums son los mismos de la 2.6 (`elev=ababe73d`, `sea=0.6661362`, `ids=fb9baa25`, `btypes=e08da5a5`, `bstr=bd30b907`, `tect=1e5c3b32`).
- En la web: subir "Gotas (miles)" a 100 o 300 y regenerar; se ven valles más marcados sin que la página se congele (la generación corre en el worker).

## Tarea 2.8: Rust y WebAssembly (2027-01-02)

### Qué hicimos
Instalamos Rust con el target `wasm32-unknown-unknown`, creamos un crate mínimo en `wasm/` con tres funciones (`add`, `sum_f32` y `scale_in_place`), lo compilamos a WebAssembly y lo llamamos desde TypeScript. La página muestra en `#wasm-status` el texto “WASM listo: 2 + 3 = 5” sin bloquear la generación del mundo.

### Conceptos nuevos
- **¿Qué es WebAssembly (WASM)?** Es un formato binario que el navegador puede ejecutar casi a velocidad nativa. Imagina que Rust escribe un manual de instrucciones en un idioma que el navegador entiende; no reemplaza a JavaScript, sino que se usa como una caja de herramientas pesada que JavaScript llama cuando conviene.
- **rustup**: es el instalador y administrador de cadenas de herramientas de Rust. Sirve para instalar versiones de Rust y agregar targets (por ejemplo, compilar para el navegador).
- **target `wasm32-unknown-unknown`**: es el “destino” de compilación. Con `rustup target add wasm32-unknown-unknown` se descarga la biblioteca estándar de Rust ya compilada para WASM de 32 bits.
- **cargo**: es el gestor de proyectos y dependencias de Rust. Compila el crate con `cargo build --release --target wasm32-unknown-unknown`.
- **wasm-bindgen (crate y CLI)**: el crate `wasm-bindgen` añade los atributos `#[wasm_bindgen]` y guarda metadatos en el `.wasm`; el comando `wasm-bindgen` lee ese archivo y genera el pegamento de JavaScript (`terraforma_wasm.js`), las declaraciones de tipos (`.d.ts`) y el `.wasm` final. Las dos versiones deben coincidir exactamente (aquí `0.2.132`) porque el formato de esos metadatos cambia entre versiones. `wasm-pack` fue archivado en 2025, por eso usamos `cargo` + `wasm-bindgen-cli`.
- **Por qué cruzar entre JavaScript y WASM cuesta**: JavaScript y WASM tienen memorias separadas. Una `Float32Array` de JavaScript no está directamente en la memoria de WASM: `wasm-bindgen` reserva espacio, copia los datos, llama a Rust y, si el arreglo es mutable, copia el resultado de vuelta al mismo arreglo de JavaScript. Como una mudanza entre dos casas: si llevas una caja pequeña el viaje se nota; si llevas un camión lleno y haces mucho trabajo dentro de WASM, el costo de cruzar se reparte y vale la pena. Por eso conviene que cada llamada pesada procese muchos datos de una vez.
- **Ejemplo pequeño**: `add(2, 3)` cruza dos enteros y devuelve 5. `sum_f32([1, 2, 3, 4])` copia cuatro floats a la memoria de WASM, suma 10 y devuelve el número. `scale_in_place([1, 2, 3], 2)` copia el arreglo, multiplica dentro de Rust y copia el resultado de vuelta sobre el **mismo** `Float32Array`, que queda `[2, 4, 6]`.
- **Por qué primero TypeScript y luego Rust**: primero escribimos el algoritmo en TypeScript para entenderlo, depurarlo y tener un resultado de referencia fácil de leer; después lo portamos a Rust para acelerar y comparamos con una medición real. Así, si Rust da otro resultado, sabemos que el error está en la traducción y no en la idea del algoritmo.

### Decisiones y detalles
- Esta PC ya tenía Rust del sistema (`rustc`/`cargo` 1.100.1), pero no tenía `rustup` ni el target `wasm32-unknown-unknown`. Instalamos `rustup` sin `sudo`; como `CARGO_HOME` ya estaba configurado en `~/.local/share/cargo`, las herramientas quedaron ahí y no en `~/.cargo`. Versiones finales: `rustc 1.101.0`, `cargo 1.101.0`, `rustup 1.29.4`.
- Se instaló `wasm-bindgen-cli` exactamente en la versión `0.2.132`, la misma que quedó en `wasm/Cargo.lock` para el crate `wasm-bindgen`.
- `wasm/Cargo.toml` usa `edition = "2021"`, `crate-type = ["cdylib"]` y en release `opt-level = 3` con `lto = true`. El `.wasm` generado pesa **20 487 bytes**.
- `scripts/build-wasm.sh` compila el crate y llama a `wasm-bindgen --target web --out-dir wasm/pkg`; se ejecuta con `npm run build:wasm`. `wasm/target` y `wasm/pkg` están en `.gitignore`, así que hay que ejecutar `npm run build:wasm` tras clonar.
- `src/wasm/loader.ts` importa el módulo generado y expone `loadWasm()`, que cachea la promesa de `init()` y devuelve las funciones con nombres camelCase: `add`, `sumF32` y `scaleInPlace`.
- `main.ts` llama a `loadWasm()` sin `await` antes de `generate()`: el mundo empieza a generarse de inmediato y el estado WASM se actualiza cuando la promesa termina. Si falla, el error se muestra en `#wasm-status`.
- Para la prueba en Node se añadió `@types/node` y se incluyó `"node"` en `types` de `tsconfig.json`. La prueba usa `initSync({ module: readFileSync(...) })` con la firma del `.d.ts` generado y `describe.skipIf` para saltarse si `wasm/pkg` no existe.

### Errores o problemas encontrados
- El instalador de `rustup` avisó que ya existía Rust del sistema y, por el `CARGO_HOME` personalizado, el entorno quedó en `~/.local/share/cargo/env` en vez de `~/.cargo/env`; se cargó esa ruta real.
- `sum_f32` con un arreglo vacío devolvía `-0` usando `.sum()`; se cambió a un bucle con acumulador `0.0` para devolver `0`.
- `tsc` no encontraba los tipos de `node:fs`, `node:path` ni `Buffer`; se instaló `@types/node` como dependencia de desarrollo y se agregó `"node"` a `types`.

### Cómo probar que funciona
- `npm run build:wasm` genera `terraforma_wasm.js`, `terraforma_wasm.d.ts`, `terraforma_wasm_bg.wasm` y `terraforma_wasm_bg.wasm.d.ts` en `wasm/pkg`.
- `npm test`: 85 pruebas pasando (82 anteriores + 3 de WASM: `add`, `sum_f32` y `scale_in_place`). Si `wasm/pkg` no existe, las 3 se saltan.
- `npx tsc --noEmit` y `npm run build` terminan sin errores.
- En la web, `#wasm-status` muestra “WASM listo: 2 + 3 = 5” y la consola no muestra errores; el mundo se sigue generando igual que antes.

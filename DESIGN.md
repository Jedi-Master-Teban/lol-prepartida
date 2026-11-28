# DESIGN.md — lol-prepartida

Dirección visual aprobada por el jugador para la página de `docs/`: **«Estandarte»**.
Este documento dice cómo se ve, cómo se mueve y cómo se construye. Lo complementan `AGENTS.md` (reglas
de trabajo) y `PLAN.md` (tareas y contrato de datos). Si algo aquí choca con `AGENTS.md` o con el contrato
de datos, gana `AGENTS.md` y hay que preguntar al supervisor.

Prototipo de referencia con datos reales del 18 nov 2026: `diseno/prototipo-estudios.html` (ábrelo con
`python3 -m http.server 8000` desde la raíz del repo y entra a `/diseno/prototipo-estudios.html`).
Es una lámina de estudios, no la página: tómalo como especificación visual y de movimiento, no copies su código
tal cual (no separa cálculo de dibujo y su mapa es un dibujo provisional).

---

## 0. Antes de construir: decisiones que necesitan al supervisor

`PLAN.md` fija el diseño visual (sección 4) y las dependencias (sección 9). Este diseño cambia tres cosas.
Ninguna tarea de construcción empieza sin que el supervisor las apruebe y las escriba en `PLAN.md`:

1. **Tokens nuevos** en `docs/css/tokens.css` (sección 2 de este documento) en lugar de los de la sección 4 de `PLAN.md`.
2. **Fuente Archivo desde Google Fonts** (`fonts.googleapis.com`). Alternativa sin red externa: copiar el
   archivo variable de Archivo (licencia OFL) en `docs/vendor/fonts/` y servirlo con `@font-face`.
3. **Las vistas nuevas se dibujan en SVG a mano**, sin Chart.js. Chart.js sigue siendo la única librería
   permitida; puede quedarse para gráficas que no cambien. Quitarlo de `docs/vendor/` es decisión aparte.

No cambia el contrato de datos (sección 3 de `PLAN.md`): todo sale de los JSON que ya existen.

---

## 1. Idea y principios

**Frase de la dirección:** la Grieta está siempre a la vista y cada dato se cuenta con el lenguaje del juego:
una repetición, una escalera de rangos, el reloj de la partida y los estandartes de tus partidas.

**Escena de uso:** antes de buscar partida o durante la selección de campeones. Lectura de 10 a 30 segundos,
a veces en el móvil. La pregunta de la página: «¿en qué me concentro esta partida?».

Principios:
1. **El juego antes que el reporte.** Nada de ejes y barras «de finanzas» cuando el juego ya tiene una forma
   para ese dato: el oro frente al rival es un tira y afloja; el CS es una carrera; las muertes van en el mapa
   y en el reloj; las partidas son estandartes.
2. **Todo se puede tocar.** Cada vista con tiempo tiene un control de minuto que se arrastra con el puntero
   y se mueve con el teclado.
3. **Un solo filtro de campeón** manda en las cinco páginas.
4. **Sin tarjetas.** Bloques sobre el azul, separados por espacio. Un único panel oscuro (`--tinta`) para
   la escena interactiva de cada sección.

Rechaza: rejilla de tarjetas, sombras, el gris azulado oscuro de la página actual, azul y rojo para victoria
y derrota, ornamentos heráldicos o filigrana, etiquetas en mayúsculas, numeración 01/02/03, iconos emoji,
animaciones en cada tarjeta, métrica gigante suelta sin contexto.

---

## 2. Tokens

Todos viven en `docs/css/tokens.css`. Ningún color o tamaño fuera de estos.
En JavaScript se leen con `token()` de `docs/js/tema.js` (Chart.js y SVG no entienden `var(--x)`).

### 2.1 Color

| Token | Valor | Uso | Contraste |
| --- | --- | --- | --- |
| `--cobalto` | `#22409A` | fondo de la página (azul de estandarte) | — |
| `--tinta` | `#0F1A3A` | panel de cada escena, marco del mapa | — |
| `--tinta-2` | `#142453` | superficies dentro de un panel (reservado) | — |
| `--petricita` | `#E6E9EF` | texto principal, marcas propias | 7,6:1 sobre cobalto · 14:1 sobre tinta |
| `--gastada` | `#B0BAD1` | texto secundario, ejes, derrota | 4,8:1 sobre cobalto · 8,2:1 sobre tinta |
| `--oro` | `#E2BC62` | metas, victoria, ventaja a tu favor, foco | 5,1:1 sobre cobalto · 9,4:1 sobre tinta |
| `--lado-azul` | `#4f78e0` | solo el lado azul del mapa (bases, torres) | gráfico |
| `--lado-rojo` | `#c4546a` | solo el lado rojo del mapa | gráfico |

Tema único oscuro (`color-scheme: dark`). No hay tema claro: el azul de estandarte es la identidad.

### 2.2 Semántica fija

- **Victoria:** oro lleno, con letra «V». **Derrota:** contorno `--gastada` hueco, con letra «D».
  En puntos del mapa y del reloj: punto lleno en oro = muerte en partida ganada; punto hueco = en partida perdida.
- **Azul y rojo** solo significan lado del mapa. Nunca resultado, nunca bueno o malo.
- **Oro** = tu meta o algo a tu favor. Una meta siempre es una línea discontinua dorada con su rótulo («tu meta 70»).
- Toda tasa o promedio con su número de partidas. Con menos de 10: «muestra pequeña».
- El color nunca va solo: letra, forma (lleno/hueco) o texto lo acompañan.

### 2.3 Tipografía

Una familia: **Archivo** variable (ejes `wdth` 62–125 y `wght`), con `font-variant-numeric: tabular-nums`
en todo el `body`. La identidad sale del eje de anchura:

| Rol | Anchura | Peso | Tamaño |
| --- | --- | --- | --- |
| Pregunta / título de sección | `font-stretch: 125%` | 700 | `clamp(24px, 3.2vw, 34px)`; portada `clamp(32px, 5vw, 52px)` |
| Reloj de la repetición | `125%` | 800 | 64 px (48 px bajo 820 px) |
| Cifra grande | `75%` | 700 | 72 px |
| Texto | `100%` | 400 | 16 px, interlineado 1,55, medida ≤ 66ch |
| Secundario y rótulos de gráfica | `100%` | 400–600 | 12–15 px |

Títulos con `text-wrap: balance`; párrafos con `text-wrap: pretty`. Sentence case. Cifras en formato
`es-CO` (`57,3`, `−335` con signo menos tipográfico).

### 2.4 Espacio y forma

- Escala de espacio: 4, 8, 12, 16, 24, 32, 48, 56 px. Separación entre secciones: 56 px con un filete
  `rgba(230,233,239,.18)` de 1 px.
- Radios: panel 6 px; mapa 4 px; botones y chips redondos (999 px). Sin sombras en ningún sitio.
- Ancho máximo 1120 px, margen lateral `max(16px, env(safe-area-inset-left))`.

### 2.5 Movimiento

```css
--ease-out: cubic-bezier(0.23, 1, 0.32, 1);   /* entradas y cambios de estado */
--ease-io:  cubic-bezier(0.77, 0, 0.175, 1);  /* desplazamientos en pantalla (reservado) */
--t-rapido: 120ms;  /* pulsar */
--t-medio:  200ms;  /* chips, resaltar */
--t-lento:  280ms;  /* abrir, caer un estandarte */
```

Reglas: solo `transform` y `opacity`; nunca `transition: all`; nada de rebotes; lo que se ve muchas veces
no se anima; el teclado nunca anima; toda animación se puede interrumpir. `prefers-reduced-motion: reduce`
muestra el estado final sin reproducir nada (ver cada componente).

---

## 3. Estructura global

```
┌──────────────────────────────────────────────────────────────────────────┐
│ SithLordDropout #LAN   Bronce III · 22 LP      Última sesión [D][V][V]   │  cabecera
│ Inicio  Pool  Línea  Muertes  Partidas                                   │  navegación (#hash)
│ Campeón (Todo el pool 56)(Ahri 31)(Cassiopeia 12)…(Todas las partidas 77)│  filtro fijo (sticky)
├──────────────────────────────┬───────────────────────────────────────────┤
│                              │                                           │
│   LA GRIETA (map11.png       │   contenido de la página                  │
│   en duotono, fija)          │                                           │
│   capas según la página      │                                           │
│                              │                                           │
└──────────────────────────────┴───────────────────────────────────────────┘
 Móvil (< 820 px): una columna; el mapa queda arriba como franja de 200 px
 y crece al tocarlo. Sin desplazamiento horizontal.
```

- La navegación sigue usando el fragmento (`#inicio`, `#pool`, `#linea`, `#muertes`, `#partidas`).
- El mapa es el mismo elemento en todas las páginas: al cambiar de página cambian sus capas, no se redibuja.
  Si el navegador tiene `document.startViewTransition`, el cambio de página usa una transición de vista con
  `view-transition-name: grieta` en el mapa (el mapa se queda; el resto se funde en 200 ms). Sin soporte,
  el cambio es inmediato.

### 3.1 Filtro de campeón (global)

- Fila de chips fija bajo la navegación: «Todo el pool» (por defecto), un chip por campeón de
  `perfil.pool` en ese orden, y «Todas las partidas» al final. Cada chip muestra su número de partidas.
- A la derecha, el total filtrado: «31 partidas», o «3 partidas · muestra pequeña».
- El valor vive en la URL como parámetro de consulta, independiente del fragmento:
  `?campeon=Ahri#linea`. Valores: `pool` (o ausente), la `clave` del campeón, `todas`. Recargar la página
  conserva el filtro; un valor desconocido vuelve a `pool`.
- **Aplica a las cinco páginas.** Cada vista recibe las partidas ya filtradas; ninguna filtra por su cuenta.
- La vista Línea conserva su selector de posición (Todas, mid, bot…), calculado sobre las partidas ya
  filtradas por campeón. Las opciones muestran su número de partidas.
- Rol de referencia para Plata, Oro y Diamante: el rol más jugado dentro del filtro. Si no hay referencia
  para ese rol (por ejemplo top), se usa `perfil.rol_principal` y se dice en texto:
  «No hay referencia de rangos para top; se muestran tus partidas de mid».
- Filtro sin partidas: cada vista muestra «Sin partidas para este filtro» en lugar de su gráfica.
- Cambiar el filtro **no** reinicia ninguna reproducción: conserva el minuto elegido y redibuja.

### 3.2 El mapa

- Imagen: `urlMinimapa(version)` de `docs/js/imagenes.js` (`map11.png`). Posiciones con
  `aCoordenadaMapa(x, y)` de `calc.js`.
- **Duotono:** la imagen se tiñe a la paleta con CSS (`filter: grayscale(1) contrast(1.1)` sobre la imagen y
  una capa `--cobalto` con `mix-blend-mode: multiply` encima, más una capa `--petricita` con
  `mix-blend-mode: screen` a baja opacidad). Referencia de la técnica: José M. Pérez, «Duotone using CSS blend
  modes». Ajusta las opacidades a ojo en un navegador real y anota los valores en la bitácora.
- Si la imagen no carga: el panel `--tinta` con el texto «No se pudo cargar el minimapa» y los puntos encima.
- Opción «Ver siempre desde tu base» (activa por defecto): las coordenadas de partidas del lado rojo se
  reflejan (`x → 14870 − x`, `y → 14980 − y`) para que tu base quede abajo a la izquierda. Texto bajo el
  interruptor: «El mapa no es perfectamente simétrico: úsalo para ver zonas, no posiciones exactas».
- Capas por página: Inicio y Línea, muertes del minuto 0 al 20 al ritmo de la repetición; Muertes, zonas o
  puntos según el tramo; Partidas, las muertes de la partida enfocada; Pool, las muertes del campeón
  enfocado.

---

## 4. Componentes

Cada componente es una vista que recibe datos calculados y solo dibuja (regla de `AGENTS.md`).
Las fórmulas van en `calc.js` (sección 6).

### 4.1 Repetición de la línea (Inicio y Línea)

Sustituye las tres gráficas de línea de Línea y los indicadores de Inicio.

- **Reloj** `mm:ss` en Archivo ancha, con «promedio de N partidas» al lado.
- **Tira y afloja del oro:** cuerda horizontal «tú — rival» con marca central «parejo». Un nudo se desplaza
  hacia el lado de quien va por delante; escala fija ±1.000 de oro (recorta en el tope). Rótulo sobre el nudo
  con el valor con signo. Tramo entre el centro y el nudo en `--oro` si vas por delante y `--gastada` si no.
  Texto a la derecha: «vas por delante» / «vas por detrás».
- **Carrera de CS:** tres barras con su número al final: «Tú» (`--petricita`), «Meta» (`--oro`,
  `meta_cs_10/10 × minuto`) y «Mediana de Oro (rol)» (`--gastada`, `curva_cs` de `referencias.json`).
  Escala fija 0–145.
- **Muertes:** cada muerte aparece en el mapa en su minuto. Contador «N hasta aquí · M antes del 14».
- **Controles:** botón «Reproducir» / «Pausar» / «Repetir» y un `input type="range"` de 0 a 20 con paso 0,05.
  Arrastrar el control pausa la reproducción.
- **Movimiento:** al entrar en pantalla por primera vez se reproduce sola a 2 minutos de juego por segundo
  (10 s). Cada muerte entra con una onda: `scale(3.2)→1` y opacidad `0→1` en 900 ms `--ease-out`. Al arrastrar
  no hay onda. Reducido: no se reproduce; muestra el minuto 20.
- Datos: `curvas.json` (`dif_oro`, `cs`), `muertes.json`, `referencias.json`.

### 4.2 Escalera de rangos (Inicio)

Sustituye las reglas horizontales bajo cada indicador.

- Tres pilares verticales: CS al minuto 10, oro frente al rival al 15 y muertes antes del 14.
  **Arriba siempre es mejor**: en muertes el eje se invierte.
- Peldaños: medianas de Plata, Oro y Diamante del rol de referencia. Si dos coinciden, un solo peldaño con
  rótulo «Plata, Oro y Diamante 0».
- Meta: línea discontinua dorada «tu meta 70».
- Tu marca: punta de flecha `--petricita` con «tú 57,3» a la izquierda.
- Brecha: corchete dorado entre tu marca y Oro con «faltan 9,7», o «mejor que Oro».
- Encabezado de cada pilar: «tú 57,3 · 50 partidas de mid», más «muestra pequeña» si aplica.
- **Movimiento:** la primera vez que entra en pantalla, la marca sube desde la base en 900 ms `--ease-out`
  y luego aparece la brecha (300 ms, retraso 700 ms). Botón «Repetir la subida». Al cambiar el filtro se
  redibuja sin subir. Reducido: ya en su lugar.
- El bloque de prioridad de Inicio («Para esta partida: CS al minuto 10») sigue usando `mayorBrecha`.

### 4.3 Reloj de muertes (Muertes)

Sustituye el histograma de muertes por minuto. Va junto al mapa de la página Muertes.

- Esfera de 30 minutos, el 0 arriba, en sentido horario. Marcas cada 5 minutos.
- Ventana de la meta: anillo interior dorado de 0 a 14 y una línea dorada en el 14 rotulada «14».
- Puntos: cada muerte en su medio minuto, apilada hacia fuera; lleno en oro si la partida se ganó, hueco si
  se perdió. Muertes del minuto 30 en adelante no caben: dilo en el texto.
- **Aguja arrastrable:** aguja `--petricita` con pomo. Se arrastra con el puntero desde cualquier punto de la
  esfera (`pointerdown` + `setPointerCapture`). Pasar del 30 al 0 no salta: se queda en el extremo.
  Teclado (elemento con `role="slider"`, `tabindex="0"`, `aria-valuemin=0`, `aria-valuemax=30`,
  `aria-valuenow`, `aria-valuetext="minuto 10, 30 muertes hasta aquí"`): flechas ±0,5 min, RePág/AvPág ±5,
  Inicio 0, Fin 30.
- Al mover la aguja: arco `--petricita` en el borde desde el 0 hasta la aguja; puntos posteriores al 12 % de
  opacidad; centro con el minuto («10:00»); lectura en vivo (`aria-live="polite"`):
  «Hasta el minuto 10: 30 muertes · en el minuto 10: 8».
- A la derecha: cifra grande «51 muertes antes del minuto 14» y el texto «De 176 muertes en 31 partidas,
  29 % caen en tu ventana de 0 a 14».
- **Movimiento:** al entrar en pantalla, un barrido de la aguja de 0 a 30 en 1,4 s (`ease-out` cúbico). Si el
  jugador toca la aguja durante el barrido, el barrido se detiene. Botón «Repetir el barrido».
  Reducido: aguja en 30, sin barrido.
- **Enlace con el mapa:** el minuto de la aguja filtra los puntos del mapa de la misma página (muertes hasta
  ese minuto dentro del tramo elegido).

### 4.4 Estandartes de partidas (Partidas)

Resumen sobre la lista de partidas, que se conserva debajo para el detalle.

- Las últimas 30 partidas del filtro, de izquierda (antigua) a derecha (reciente), colgadas de una barra.
- Largo del estandarte = duración (eje vertical en minutos, 0–50). Cola en forma de golondrina.
- Ganada: estandarte relleno `--cobalto` con borde más claro y ficha «V» dorada llena. Perdida: solo contorno
  `--gastada` y ficha «D» hueca.
- Muescas horizontales `--petricita` = muertes en su minuto. Rombos `--oro` = ítems completos (`compras.json`).
- Línea discontinua dorada en el minuto 14 rotulada «minuto 14».
- Pasar el cursor o el foco (`tabindex="0"`) resalta uno (los demás al 45 %) y llena la franja de detalle
  (`aria-live="polite"`): «Derrota con Ahri · contra Annie · 15 nov · 19 min · KDA 0/2/1 · 1 muerte antes
  del 14 · Oro al 15 +198 · 1 ítem completo». Tocar uno abre su fila en la lista de abajo.
- **Movimiento:** caen en cascada la primera vez y al cambiar el filtro: `scaleY(0)→1` desde arriba, 280 ms
  `--ease-out`, 20 ms entre cada uno. Reducido: ya colgados.

### 4.5 Pool (pendiente de estudio)

Propuesta inicial, para validar con un prototipo antes de construir: una fila de retratos (72 px) como en
la selección de campeones. Tocar uno lo expande en el sitio (200 ms) y muestra sus pilares pequeños, sus
victorias como fichas V/D y sus muertes en el mapa. Tocar un retrato también fija el filtro global a ese
campeón. Fuera del pool, una lista compacta debajo.

### 4.6 Chips, botones y foco

- Chip: borde `rgba(230,233,239,.35)`, texto `--petricita`; seleccionado: fondo `--petricita`, texto
  `--tinta`, peso 600; `aria-pressed`.
- Botón: fondo `--petricita`, texto `--tinta`, 600, `:active` con `scale(.97)` en 120 ms.
- Foco: `outline: 2px solid var(--oro)` con `outline-offset: 3px` solo en `:focus-visible`.
- Objetivos táctiles de al menos 44 px de alto en móvil.

---

## 5. Contenido por página

| Página | Pregunta | Bloques, en orden |
| --- | --- | --- |
| Inicio | ¿En qué me concentro esta partida? | Prioridad («Para esta partida: CS al minuto 10» con `mayorBrecha`); escalera de rangos; repetición compacta (reloj, cuerda y carrera); aviso de sesión |
| Pool | ¿Qué campeón me conviene? | Fila de retratos (4.5); fuera del pool |
| Línea | ¿Cómo va mi línea minuto a minuto? | Selector de posición; repetición completa (4.1); tasa de victorias según muertes antes del 14 frente a Oro |
| Muertes | ¿Dónde y cuándo muero? | Mapa grande con tramo, lado y «ver desde tu base»; reloj de muertes enlazado (4.3) |
| Partidas | ¿Cómo vengo? | Estandartes (4.4); lista de partidas con detalle (curva de oro, CS contra la meta y compras) |

Textos: todo en español, sentence case, sin etiquetas en mayúsculas. Los botones dicen lo que hacen
(«Reproducir», «Repetir el barrido»). No se inventa ningún consejo de juego: los textos solo describen
los datos.

---

## 6. Arquitectura

- Sin framework ni compilación. Módulos ES en `docs/js/`.
- `docs/js/filtro.js` (nuevo): lee y escribe `?campeon=` con `URLSearchParams` y `history.replaceState`;
  expone el valor actual y avisa a las vistas cuando cambia.
- `main.js`: aplica el filtro una vez y pasa a cada vista `render(contenedor, datosFiltrados)`.
- Vistas nuevas en `docs/js/vistas/`: `repeticion.js`, `escalera.js`, `reloj.js`, `estandartes.js`,
  `grieta.js` (el mapa compartido). Cada una exporta `render` y, si tiene estado (minuto, reproducción),
  `destruir` para cancelar `requestAnimationFrame` y observadores.
- **Funciones puras nuevas en `calc.js`, con pruebas en `calc.test.js`:**
  - `filtrarPorCampeon(partidas, seleccion)` — `pool`, `todas` o una clave.
  - `rolDominante(partidas)` y `rolDeReferenciaFiltrado(partidas, referencias, perfil)`.
  - `interpolarCurva(curva, minuto)` — minuto fraccionario; `null` se ignora.
  - `reflejarLado(x, y, lado)` — refleja si `lado === "rojo"`.
  - `muertesDelFiltro(muertes, partidas, hastaMinuto)`.
  - `apilarPorMedioMinuto(muertes, limiteMinuto)` — índice de pila de cada muerte para el reloj.
  - `minutoDesdeAngulo(angulo, minutoAnterior)` — con el tope en 0 y 30.
  - `posicionEnPilar(valor, extremos, mayorEsMejor)` — arriba es mejor.
  - Reutiliza las que ya existen: `curvaPromedio`, `aCoordenadaMapa`, `mayorBrecha`, `agruparMarcas`,
    `brechaIqr`, `valoresDelRol`.
- Cada `canvas` o `svg` va en un contenedor con altura fija en CSS (regla de T06b). Los SVG se redibujan al
  cambiar el tamaño de la ventana con un retraso de 150 ms.
- Imágenes con `alt` y texto de respaldo si no cargan (`imagenes.js`).

---

## 7. Verificación

Para cada tarea de construcción, en un navegador real (`python3 -m http.server 8000 -d docs`):

1. A 1440, 768 y 390 px: sin desplazamiento horizontal
   (`document.documentElement.scrollWidth === innerWidth`); títulos en dos líneas como máximo.
2. Filtro: cambiar a Ahri muestra «31 partidas» y todas las vistas dicen 31 (con los datos del 18 nov 2026;
   cambia al ingerir partidas). `?campeon=Ahri` sobrevive a recargar.
3. Reloj: arrastrar la aguja al minuto 10 con «Ahri» da «Hasta el minuto 10: 30 muertes» (mismos datos).
   Con el teclado, flecha derecha avanza 0,5 min.
4. Repetición: «Pausar», arrastrar el control y «Reproducir» funcionan; a 20 min el botón dice «Repetir».
5. Con `prefers-reduced-motion: reduce` (DevTools, Rendering) nada se reproduce solo y todo muestra su estado final.
6. Contraste: los pares de la tabla 2.1 se mantienen; ningún texto con `--gastada` sobre `--tinta-2`.
7. Teclado: se llega con Tab a chips, botones, reloj y estandartes; el foco se ve.
8. `pytest` y `node --test docs/js/calc.test.js` pasan.
9. Anota en `BITACORA.md` las medidas y una captura descrita por página.

---

## 8. Referencias

| Término | Para qué | Enlace |
| --- | --- | --- |
| Playback sobre mapa | Repetición sobre la Grieta | https://labs.strava.com/flyby/viewer/ · https://docs.kepler.gl/docs/user-guides/c-types-of-layers/k-trip |
| Linked brushing | Un minuto que mueve varias vistas | https://old.observablehq.com/blog/linked-brushing |
| Radial time chart | Reloj de muertes | https://observablehq.com/@d3/radial-area-chart/2 |
| View Transitions | Mapa fijo entre páginas | https://developer.chrome.com/docs/web-platform/view-transitions/same-document |
| Scroll-driven animations | Mapa que se encoge a franja en móvil (opcional) | https://scroll-driven-animations.style/ |
| Duotone con CSS | Minimapa en la paleta | https://jmperezperez.com/blog/duotone-using-css-blend-modes/ |
| Archivo | Fuente con eje de anchura | https://fonts.google.com/specimen/Archivo |
| Natural motion | Curvas y regla de frecuencia | https://emilkowal.ski/ui/great-animations |
| Demacia | Origen de la paleta (solo materiales, sin ornamento) | https://universe.leagueoflegends.com/en_US/region/demacia/ |

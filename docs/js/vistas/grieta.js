/* La Grieta: el mapa compartido por todas las páginas (DESIGN.md, sección 3.2).
   Un solo elemento: al cambiar de página cambian sus capas (puntos), no se redibuja.
   Los puntos se crean una vez por conjunto (fijarPuntos) y se muestran u ocultan (mostrar). */

import { aCoordenadaMapa, reflejarLado } from "../calc.js";
import { urlMinimapa } from "../imagenes.js";

let raiz = null;
let capa = null;
let puntos = []; // { datos, el, visible }
let reflejo = true;
let aviso = null;

export function montarGrieta(contenedor, version) {
  contenedor.innerHTML = "";
  raiz = document.createElement("div");
  raiz.className = "grieta";
  raiz.innerHTML = `
    <div class="grieta-marco" role="img" aria-label="Mapa de La Grieta con las muertes">
      <img class="grieta-img" alt="" decoding="async">
      <div class="grieta-tinte"></div>
      <div class="grieta-luz"></div>
      <div class="grieta-sin-imagen" hidden>No se pudo cargar el minimapa</div>
      <div class="grieta-puntos"></div>
    </div>
    <label class="grieta-reflejo">
      <input type="checkbox" checked>
      <span>Ver siempre desde tu base</span>
    </label>
    <p class="grieta-nota">El mapa no es perfectamente simétrico: úsalo para ver zonas, no posiciones exactas.</p>
    <p class="grieta-leyenda"><span class="punto lleno"></span> muerte en partida ganada
      <span class="punto hueco"></span> en partida perdida</p>`;
  contenedor.appendChild(raiz);
  capa = raiz.querySelector(".grieta-puntos");
  const img = raiz.querySelector(".grieta-img");
  aviso = raiz.querySelector(".grieta-sin-imagen");
  img.addEventListener("error", () => {
    img.hidden = true;
    raiz.querySelector('.grieta-marco').classList.add('sin-imagen');
    aviso.hidden = false;
  });
  img.src = urlMinimapa(version);
  // En móvil el mapa es una franja que crece al tocarla.
  const marco = raiz.querySelector(".grieta-marco");
  marco.addEventListener("click", () => marco.classList.toggle("abierto"));
  const casilla = raiz.querySelector("input");
  casilla.checked = reflejo;
  casilla.addEventListener("change", () => {
    reflejo = casilla.checked;
    for (const p of puntos) colocar(p);
  });
}

function colocar(p) {
  const { x, y } = reflejo ? reflejarLado(p.datos.x, p.datos.y, p.datos.lado) : p.datos;
  const { izquierda, arriba } = aCoordenadaMapa(x, y);
  p.el.style.left = `${izquierda}%`;
  p.el.style.top = `${arriba}%`;
}

/* Sustituye las capas: [{ x, y, lado, victoria, minuto, titulo }]. Todos nacen ocultos. */
export function fijarPuntos(lista) {
  if (!capa) return;
  capa.innerHTML = "";
  puntos = lista.map((datos) => {
    const el = document.createElement("span");
    el.className = `punto ${datos.victoria ? "lleno" : "hueco"}`;
    el.hidden = true;
    if (datos.titulo) el.title = datos.titulo;
    capa.appendChild(el);
    const p = { datos, el, visible: false };
    colocar(p);
    return p;
  });
}

/* Muestra los puntos para los que predicado(datos) es verdadero. Con onda, los que acaban de
   aparecer entran con la onda de la repetición. */
export function mostrar(predicado, onda = false) {
  for (const p of puntos) {
    const ver = predicado(p.datos);
    if (ver === p.visible) continue;
    p.visible = ver;
    p.el.hidden = !ver;
    p.el.classList.remove("onda");
    if (ver && onda) {
      void p.el.offsetWidth; // reinicia la animación
      p.el.classList.add("onda");
    }
  }
}

export function limpiar() {
  fijarPuntos([]);
}

export function cantidadVisible() {
  return puntos.filter((p) => p.visible).length;
}

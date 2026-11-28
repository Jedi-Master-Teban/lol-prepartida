/* Filtro global de campeón (DESIGN.md, sección 3.1).
   El valor vive en la URL (?campeon=…), independiente del fragmento (#linea).
   Valores: "pool" (o ausente), la clave de un campeón, "todas". Uno desconocido vuelve a "pool". */

import { filtrarPorCampeon } from "./calc.js";

export function leerFiltro(claves, busqueda = location.search) {
  const v = new URLSearchParams(busqueda).get("campeon");
  if (v === "todas") return "todas";
  if (v && claves.includes(v)) return v;
  return "pool";
}

export function escribirFiltro(valor) {
  const url = new URL(location.href);
  if (valor === "pool") url.searchParams.delete("campeon");
  else url.searchParams.set("campeon", valor);
  history.replaceState(null, "", url);
}

/* Dibuja los chips en `contenedor`. `alCambiar(valor)` se llama al elegir uno. */
export function montarFiltro(contenedor, datos, valorInicial, alCambiar) {
  const { partidas, meta } = datos;
  const pool = meta.perfil.pool;
  const nombres = {};
  for (const info of Object.values(datos.estaticos.campeones || {})) {
    if (info.clave) nombres[info.clave] = info.nombre;
  }
  const opciones = [
    { valor: "pool", texto: "Todo el pool" },
    ...pool.map((c) => ({ valor: c, texto: nombres[c] || c })),
    { valor: "todas", texto: "Todas las partidas" },
  ];

  contenedor.innerHTML = "";
  const chips = document.createElement("div");
  chips.className = "chips";
  const botones = new Map();
  for (const o of opciones) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.dataset.valor = o.valor;
    const n = filtrarPorCampeon(partidas, o.valor).length;
    b.innerHTML = `<span class="t"></span><span class="n">${n}</span>`;
    b.querySelector(".t").textContent = o.texto;
    b.setAttribute("aria-label", `${o.texto}, ${n} partidas`);
    b.addEventListener("click", () => alCambiar(o.valor));
    chips.appendChild(b);
    botones.set(o.valor, b);
  }
  const total = document.createElement("span");
  total.className = "total";
  total.setAttribute("aria-live", "polite");
  contenedor.append(chips, total);

  function marcar(valor) {
    for (const [v, b] of botones) b.setAttribute("aria-pressed", String(v === valor));
    const n = filtrarPorCampeon(partidas, valor).length;
    total.textContent = `${n} partida${n === 1 ? "" : "s"}${n < 10 ? " · muestra pequeña" : ""}`;
  }
  marcar(valorInicial);
  return { marcar };
}

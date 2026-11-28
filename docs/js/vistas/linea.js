/* Vista Línea (DESIGN.md, sección 5): selector de posición, repetición completa y
   tasa de victorias según muertes antes del 14 frente a Oro. */

import { rolDeReferenciaFiltrado } from "../calc.js";
import * as repeticion from "./repeticion.js";

const ROL = { MIDDLE: "mid", BOTTOM: "ADC", TOP: "top", JUNGLE: "jungla", UTILITY: "soporte" };
const pct = (n) => n.toLocaleString("es-CO", { maximumFractionDigits: 0 });

function grupoMuertes(partidas, clave) {
  const g = partidas.filter((p) => (clave === "2+" ? p.muertes_14 >= 2 : p.muertes_14 === Number(clave)));
  const v = g.filter((p) => p.victoria).length;
  return { n: g.length, tasa: g.length ? (100 * v) / g.length : null };
}

function bloqueMuertes(destino, partidas, datos) {
  const { referencias, meta } = datos;
  const rol = rolDeReferenciaFiltrado(partidas, referencias, meta.perfil).rol;
  const ref = referencias?.rangos?.GOLD?.[rol]?.por_muertes_14 || [];
  const filas = [
    ["0", "0 muertes"],
    ["1", "1 muerte"],
    ["2+", "2 o más muertes"],
  ].map(([clave, texto]) => {
    const tu = grupoMuertes(partidas, clave);
    const oro = ref.find((r) => r.muertes === clave);
    return `
      <div class="fila-tasa">
        <span class="et">${texto}</span>
        <div class="tasa-barras">
          <div class="tasa tu" title="Tú"><i style="width:${tu.tasa ?? 0}%"></i>
            <b>${tu.tasa == null ? "—" : pct(tu.tasa) + " %"} · ${tu.n} partida${tu.n === 1 ? "" : "s"}${tu.n > 0 && tu.n < 10 ? " · muestra pequeña" : ""}</b></div>
          ${oro ? `<div class="tasa oro" title="Oro"><i style="width:${oro.tasa}%"></i><b>Oro ${pct(oro.tasa)} % · ${oro.partidas} partidas</b></div>` : ""}
        </div>
      </div>`;
  });
  destino.innerHTML = `<h3 class="rep-titulo">Tasa de victorias según muertes antes del 14</h3>${filas.join("")}
    <p class="nota">Comparado con partidas de ${ROL[rol] || rol} en Oro. Las barras son tasas de victoria, no probabilidades.</p>`;
}

export function destruir() {
  repeticion.destruir();
}

export function render(contenedor, datos) {
  const { partidas } = datos;
  const posiciones = [...new Set(partidas.map((p) => p.posicion).filter(Boolean))].sort();
  contenedor.innerHTML = `
    <div class="selectores fila">
      <label>Posición <select class="select-posicion"></select></label>
    </div>
    <div class="linea-repeticion"></div>
    <div class="linea-muertes bloque"></div>`;
  const sel = contenedor.querySelector("select");
  sel.innerHTML =
    `<option value="Todas">Todas (${partidas.length})</option>` +
    posiciones
      .map((pos) => `<option value="${pos}">${ROL[pos] || pos} (${partidas.filter((p) => p.posicion === pos).length})</option>`)
      .join("");
  const destRep = contenedor.querySelector(".linea-repeticion");
  const destMuertes = contenedor.querySelector(".linea-muertes");

  function dibujar() {
    const sub = sel.value === "Todas" ? partidas : partidas.filter((p) => p.posicion === sel.value);
    const ids = new Set(sub.map((p) => p.match_id));
    const d = { ...datos, partidas: sub, muertes: datos.muertes.filter((m) => ids.has(m.match_id)) };
    repeticion.render(destRep, d);
    bloqueMuertes(destMuertes, sub, d);
  }
  sel.addEventListener("change", dibujar);
  dibujar();
}

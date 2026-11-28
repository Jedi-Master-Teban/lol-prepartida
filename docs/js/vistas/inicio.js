/* Vista Inicio (DESIGN.md, sección 5): ¿En qué me concentro esta partida?
   Prioridad, escalera de rangos, repetición compacta y aviso de sesión. */

import { resumen, partidasDeHoy } from "../calc.js";
import * as escalera from "./escalera.js";
import * as repeticion from "./repeticion.js";

const num = (n, d = 1) => n.toLocaleString("es-CO", { minimumFractionDigits: d, maximumFractionDigits: d });

export function destruir() {
  escalera.destruir();
  repeticion.destruir();
}

function fichas(partidas) {
  return partidas
    .slice(-10)
    .map((p) =>
      p.victoria
        ? '<span class="ficha v" title="Victoria">V</span>'
        : '<span class="ficha d" title="Derrota">D</span>'
    )
    .join("");
}

export function render(contenedor, datos) {
  const { partidas, meta } = datos;
  const perfil = meta.perfil;
  const res = resumen(partidas);
  const hoy = partidasDeHoy(partidas, perfil, new Date());

  contenedor.innerHTML = `
    <div class="resumen-linea">
      <p><strong>${num(res.tasa, 0)} %</strong> de victorias · ${res.victorias} de ${res.partidas} partidas${
        res.partidas < 10 ? " · muestra pequeña" : ""
      }</p>
      <p class="fichas" aria-label="Últimas ${Math.min(10, partidas.length)} partidas">${fichas(partidas)}</p>
    </div>
    <div class="inicio-escalera bloque"></div>
    <div class="inicio-repeticion bloque"></div>
    <div class="inicio-sesion"></div>`;

  escalera.render(contenedor.querySelector(".inicio-escalera"), datos);
  repeticion.render(contenedor.querySelector(".inicio-repeticion"), datos, { compacta: true });

  if (hoy.length >= perfil.partidas_por_sesion) {
    const ganadas = hoy.filter((p) => p.victoria).length;
    contenedor.querySelector(".inicio-sesion").innerHTML = `<p class="aviso-sesion"><strong>Aviso de sesión:</strong> llevas ${hoy.length} partida${
      hoy.length !== 1 ? "s" : ""
    } (${ganadas} ganada${ganadas !== 1 ? "s" : ""}).</p>`;
  }
}

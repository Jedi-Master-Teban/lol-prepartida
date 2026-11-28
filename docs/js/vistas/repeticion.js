/* Repetición de la línea (DESIGN.md, sección 4.1): reloj, tira y afloja del oro,
   carrera de CS y muertes en La Grieta. Exporta render y destruir. */

import {
  curvaPromedio,
  interpolarCurva,
  rolDeReferenciaFiltrado,
  muertesDelFiltro,
} from "../calc.js";
import * as grieta from "./grieta.js";

const ESCALA_ORO = 1000;
const ESCALA_CS = 145;
const MINUTOS = 20;
const RITMO = 2; // minutos de juego por segundo
const ROL = { MIDDLE: "mid", BOTTOM: "ADC", TOP: "top", JUNGLE: "jungla", UTILITY: "soporte" };

/* Estado que sobrevive a un cambio de filtro: no reinicia la reproducción. */
const estado = { visto: false, minuto: 0, reproduciendo: false };
let raf = 0;
let observador = null;

const signo = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(Math.round(n)).toLocaleString("es-CO");
const num = (n, d = 1) => n.toLocaleString("es-CO", { minimumFractionDigits: d, maximumFractionDigits: d });

function reloj(minuto) {
  const total = Math.floor(minuto * 60);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function destruir() {
  cancelAnimationFrame(raf);
  raf = 0;
  if (observador) observador.disconnect();
  observador = null;
}

/* opciones.compacta: sin controles extra (Inicio). */
export function render(contenedor, datos, opciones = {}) {
  destruir();
  const { partidas, curvas, muertes, meta, referencias } = datos;
  const ids = partidas.map((p) => p.match_id);
  const oro = curvaPromedio(curvas, ids, "dif_oro", MINUTOS);
  const cs = curvaPromedio(curvas, ids, "cs", MINUTOS);
  const rolRef = rolDeReferenciaFiltrado(partidas, referencias, meta.perfil);
  const mediana = referencias?.rangos?.GOLD?.[rolRef.rol]?.curva_cs || null;
  const metaCs10 = meta.perfil.meta_cs_10;
  const deLaPartida = muertesDelFiltro(muertes, partidas);
  const antes14 = deLaPartida.filter((m) => m.minuto < 14).length;
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;

  contenedor.innerHTML = `
    <div class="repeticion">
      <div class="rep-cabeza">
        <span class="rep-reloj" aria-hidden="true">00:00</span>
        <span class="rep-quien">promedio de ${partidas.length} partida${partidas.length === 1 ? "" : "s"}${
          partidas.length < 10 ? " · muestra pequeña" : ""
        }</span>
      </div>
      <div class="rep-lectura" aria-live="off"></div>
      <div class="rep-bloque">
        <h3 class="rep-titulo">Oro frente al rival</h3>
        <div class="cuerda">
          <span class="cuerda-extremo izq">tú</span>
          <div class="cuerda-pista">
            <div class="cuerda-tramo"></div>
            <div class="cuerda-centro"><span>parejo</span></div>
            <div class="cuerda-nudo"><span class="cuerda-valor"></span></div>
          </div>
          <span class="cuerda-extremo der">rival</span>
        </div>
        <p class="rep-estado"></p>
      </div>
      <div class="rep-bloque">
        <h3 class="rep-titulo">Carrera de CS</h3>
        <div class="carrera">
          <div class="barra-cs" data-id="tu"><span class="et">Tú</span><div class="pista"><i></i></div><b></b></div>
          <div class="barra-cs meta" data-id="meta"><span class="et">Meta</span><div class="pista"><i></i></div><b></b></div>
          ${
            mediana
              ? `<div class="barra-cs ref" data-id="ref"><span class="et">Mediana de Oro (${ROL[rolRef.rol] || rolRef.rol})</span><div class="pista"><i></i></div><b></b></div>`
              : ""
          }
        </div>
        ${
          rolRef.sustituido
            ? `<p class="nota">No hay referencia de rangos para ${ROL[rolRef.pedido] || rolRef.pedido}; se muestran tus partidas de ${ROL[rolRef.rol] || rolRef.rol}.</p>`
            : ""
        }
      </div>
      <div class="rep-controles">
        <button type="button" class="boton" data-accion="reproducir">Reproducir</button>
        <input type="range" min="0" max="${MINUTOS}" step="0.05" value="0" aria-label="Minuto de la partida">
      </div>
      <p class="rep-muertes"></p>
    </div>`;

  const q = (s) => contenedor.querySelector(s);
  const elReloj = q(".rep-reloj");
  const nudo = q(".cuerda-nudo");
  const tramo = q(".cuerda-tramo");
  const valorNudo = q(".cuerda-valor");
  const estadoOro = q(".rep-estado");
  const rango = q("input[type=range]");
  const boton = q("[data-accion=reproducir]");
  const textoMuertes = q(".rep-muertes");
  const lectura = q(".rep-lectura");

  grieta.fijarPuntos(
    deLaPartida.map((m) => ({
      x: m.x, y: m.y, lado: m.lado, victoria: m.victoria, minuto: m.minuto,
      titulo: `Minuto ${num(m.minuto)} · ${m.victoria ? "partida ganada" : "partida perdida"}`,
    }))
  );

  let ultimoVisible = -1;
  function pintar(minuto, conOnda) {
    elReloj.textContent = reloj(minuto);
    const o = interpolarCurva(oro, minuto) ?? 0;
    const pos = 50 + (Math.max(-ESCALA_ORO, Math.min(ESCALA_ORO, o)) / ESCALA_ORO) * 50;
    nudo.style.left = `${pos}%`;
    tramo.style.left = `${Math.min(50, pos)}%`;
    tramo.style.width = `${Math.abs(pos - 50)}%`;
    tramo.classList.toggle("adelante", o > 0);
    valorNudo.textContent = signo(o);
    estadoOro.textContent = o > 0 ? "vas por delante" : o < 0 ? "vas por detrás" : "parejo";

    const tu = interpolarCurva(cs, minuto) ?? 0;
    const lim = metaCs10 ? (metaCs10 / 10) * minuto : 0;
    const ref = mediana ? interpolarCurva(mediana, minuto) : null;
    const fijar = (id, v) => {
      const fila = q(`[data-id=${id}]`);
      if (!fila) return;
      fila.querySelector("i").style.transform = `scaleX(${Math.min(1, v / ESCALA_CS)})`;
      fila.querySelector("b").textContent = num(v, 0);
    };
    fijar("tu", tu);
    fijar("meta", lim);
    if (ref != null) fijar("ref", ref);

    const hasta = deLaPartida.filter((m) => m.minuto <= minuto).length;
    textoMuertes.textContent = `${hasta} hasta aquí · ${antes14} antes del 14`;
    lectura.textContent = `Minuto ${Math.floor(minuto)}: oro ${signo(o)}, CS ${num(tu, 0)} (meta ${num(lim, 0)}), ${hasta} muertes hasta aquí.`;
    grieta.mostrar((d) => d.minuto <= minuto, conOnda && hasta !== ultimoVisible);
    ultimoVisible = hasta;
    rango.value = String(minuto);
  }

  function parar() {
    cancelAnimationFrame(raf);
    raf = 0;
    estado.reproduciendo = false;
    boton.textContent = estado.minuto >= MINUTOS ? "Repetir" : "Reproducir";
  }

  function reproducir() {
    if (estado.minuto >= MINUTOS) estado.minuto = 0;
    estado.reproduciendo = true;
    estado.visto = true;
    boton.textContent = "Pausar";
    let previo = performance.now();
    const paso = (t) => {
      estado.minuto = Math.min(MINUTOS, estado.minuto + ((t - previo) / 1000) * RITMO);
      previo = t;
      pintar(estado.minuto, true);
      if (estado.minuto >= MINUTOS) return parar();
      raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
  }

  boton.addEventListener("click", () => (estado.reproduciendo ? parar() : reproducir()));
  rango.addEventListener("input", () => {
    parar();
    estado.minuto = Number(rango.value);
    estado.visto = true;
    pintar(estado.minuto, false);
  });

  // Primera vez: se reproduce sola al entrar en pantalla. Después, conserva el minuto.
  if (reducido) {
    estado.minuto = MINUTOS;
    estado.visto = true;
    pintar(MINUTOS, false);
    boton.textContent = "Repetir";
  } else if (estado.visto) {
    pintar(estado.minuto, false);
    if (estado.reproduciendo) reproducir();
    else boton.textContent = estado.minuto >= MINUTOS ? "Repetir" : "Reproducir";
  } else {
    pintar(0, false);
    observador = new IntersectionObserver((entradas) => {
      if (entradas.some((e) => e.isIntersecting) && !estado.visto) {
        observador.disconnect();
        reproducir();
      }
    }, { threshold: 0.5 });
    observador.observe(contenedor);
  }
}

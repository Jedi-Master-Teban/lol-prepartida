/* Reloj de muertes (DESIGN.md, sección 4.3). Esfera de 30 minutos con aguja arrastrable,
   enlazada con La Grieta. Exporta render y destruir. */

import { apilarPorMedioMinuto, minutoDesdeAngulo, muertesDelFiltro } from "../calc.js";
import * as grieta from "./grieta.js";

const C = 200; // centro del viewBox 400×400
const R = 140; // radio de la esfera
const VENTANA = 14;
const TOPE = 30;
const TRAMOS = {
  todo: [0, Infinity],
  "0-14": [0, 14],
  "14-25": [14, 25],
  "25+": [25, Infinity],
};

let raf = 0;
let limpiarEventos = [];

export function destruir() {
  cancelAnimationFrame(raf);
  raf = 0;
  limpiarEventos.forEach((f) => f());
  limpiarEventos = [];
}

const polar = (minuto, radio) => {
  const a = ((minuto / TOPE) * 360 * Math.PI) / 180;
  return { x: C + radio * Math.sin(a), y: C - radio * Math.cos(a) };
};

function arco(hasta, radio) {
  if (hasta <= 0) return "";
  const fin = polar(Math.min(hasta, TOPE - 0.0001), radio);
  const grande = (hasta / TOPE) * 360 > 180 ? 1 : 0;
  const ini = polar(0, radio);
  return `M ${ini.x} ${ini.y} A ${radio} ${radio} 0 ${grande} 1 ${fin.x} ${fin.y}`;
}

const cro = (n) => n.toLocaleString("es-CO");
const mmss = (m) => {
  const t = Math.floor(m * 60);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};
const redondear = (m) => Math.round(m * 2) / 2;
const etiquetaMinuto = (m) => (Number.isInteger(m) ? String(m) : m.toLocaleString("es-CO"));

export function render(contenedor, datos) {
  destruir();
  const { partidas, muertes } = datos;
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const todas = muertesDelFiltro(muertes, partidas);

  contenedor.innerHTML = `
    <div class="selectores fila">
      <label>Lado <select data-f="lado"><option value="todos">Todos</option><option value="azul">Azul</option><option value="rojo">Rojo</option></select></label>
      <label>Tramo del mapa <select data-f="tramo"><option value="todo">Toda la partida</option><option value="0-14">0–14 min</option><option value="14-25">14–25 min</option><option value="25+">25+ min</option></select></label>
    </div>
    <div class="reloj-panel">
      <div class="reloj" role="slider" tabindex="0" aria-label="Minuto de la partida"
           aria-valuemin="0" aria-valuemax="${TOPE}" aria-valuenow="0" aria-valuetext="">
        <svg viewBox="0 0 400 400" aria-hidden="true">
          <circle cx="${C}" cy="${C}" r="${R}" class="esfera"/>
          <path class="ventana" d="${arco(VENTANA, R - 16)}"/>
          <g class="marcas"></g>
          <line class="linea14" x1="${C}" y1="${C}" x2="${polar(VENTANA, R + 6).x}" y2="${polar(VENTANA, R + 6).y}"/>
          <text class="rotulo14" x="${polar(VENTANA, R + 20).x}" y="${polar(VENTANA, R + 20).y}">14</text>
          <g class="puntos-reloj"></g>
          <path class="arco-aguja"/>
          <line class="aguja" x1="${C}" y1="${C}"/>
          <circle class="pomo" r="8"/>
          <text class="centro-minuto" x="${C}" y="${C + 8}">00:00</text>
        </svg>
      </div>
      <div class="reloj-datos">
        <p class="cifra-grande"></p>
        <p class="reloj-texto"></p>
        <p class="nota reloj-fuera"></p>
        <p class="reloj-lectura" aria-live="polite"></p>
        <button type="button" class="boton secundario" data-accion="barrido">Repetir el barrido</button>
      </div>
    </div>`;

  const q = (s) => contenedor.querySelector(s);
  const reloj = q(".reloj");
  const svg = q("svg");
  const aguja = q(".aguja");
  const pomo = q(".pomo");
  const arcoAguja = q(".arco-aguja");
  const centro = q(".centro-minuto");
  const lectura = q(".reloj-lectura");
  const selLado = q("[data-f=lado]");
  const selTramo = q("[data-f=tramo]");

  // Marcas cada 5 minutos
  let marcas = "";
  for (let m = 0; m < TOPE; m += 5) {
    const a = polar(m, R);
    const b = polar(m, R - 10);
    const t = polar(m, R - 26);
    marcas += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/><text x="${t.x}" y="${t.y + 4}">${m}</text>`;
  }
  q(".marcas").innerHTML = marcas;

  let minuto = reducido ? TOPE : 0;
  let delLado = [];
  let apiladas = [];

  function datosDelLado() {
    const lado = selLado.value;
    delLado = lado === "todos" ? todas : todas.filter((m) => m.lado === lado);
    const maxPila = Math.max(0, ...apilarPorMedioMinuto(delLado, TOPE).map((e) => e.pila));
    const paso = Math.min(8, 36 / (maxPila + 1));
    apiladas = apilarPorMedioMinuto(delLado, TOPE).map((e) => ({ ...e, paso }));

    q(".puntos-reloj").innerHTML = apiladas
      .map((e) => {
        const p = polar(e.medio + 0.25, R + 14 + e.pila * e.paso);
        const clase = e.muerte.victoria ? "lleno" : "hueco";
        return `<circle class="pr ${clase}" data-m="${e.muerte.minuto}" cx="${p.x}" cy="${p.y}" r="3.2"/>`;
      })
      .join("");

    const antes14 = delLado.filter((m) => m.minuto < VENTANA).length;
    const fuera = delLado.filter((m) => m.minuto >= TOPE).length;
    const idsPartidas = new Set(delLado.map((m) => m.match_id));
    q(".cifra-grande").innerHTML = `<span class="cifra">${cro(antes14)}</span> <span class="cifra-texto">muerte${antes14 === 1 ? "" : "s"} antes del minuto ${VENTANA}</span>`;
    q(".reloj-texto").textContent = delLado.length
      ? `De ${cro(delLado.length)} muertes en ${cro(partidas.filter((p) => selLado.value === "todos" || p.lado === selLado.value).length)} partidas, ${Math.round((100 * antes14) / delLado.length)} % caen en tu ventana de 0 a ${VENTANA}.`
      : "No hay muertes para este lado.";
    q(".reloj-fuera").textContent = fuera
      ? `${fuera} muerte${fuera === 1 ? "" : "s"} del minuto ${TOPE} en adelante no caben en el reloj.`
      : "";
    ligarMapa();
  }

  function ligarMapa() {
    const [desde, hasta] = TRAMOS[selTramo.value];
    const delTramo = delLado.filter((m) => m.minuto >= desde && m.minuto < hasta);
    grieta.fijarPuntos(
      delTramo.map((m) => ({
        x: m.x, y: m.y, lado: m.lado, victoria: m.victoria, minuto: m.minuto,
        titulo: `Minuto ${m.minuto.toLocaleString("es-CO", { maximumFractionDigits: 1 })} · ${m.victoria ? "partida ganada" : "partida perdida"}`,
      }))
    );
    grieta.mostrar((d) => d.minuto <= minuto);
  }

  function pintar() {
    const p = polar(minuto, R);
    aguja.setAttribute("x2", p.x);
    aguja.setAttribute("y2", p.y);
    pomo.setAttribute("cx", p.x);
    pomo.setAttribute("cy", p.y);
    arcoAguja.setAttribute("d", arco(minuto, R));
    centro.textContent = mmss(minuto);
    const hasta = delLado.filter((m) => m.minuto <= minuto).length;
    const enMinuto = delLado.filter((m) => Math.floor(m.minuto) === Math.floor(minuto)).length;
    const mEntero = Math.floor(minuto);
    reloj.setAttribute("aria-valuenow", String(redondear(minuto)));
    reloj.setAttribute("aria-valuetext", `minuto ${etiquetaMinuto(redondear(minuto))}, ${hasta} muertes hasta aquí`);
    lectura.textContent = `Hasta el minuto ${mEntero}: ${hasta} muerte${hasta === 1 ? "" : "s"} · en el minuto ${mEntero}: ${enMinuto}`;
    for (const c of svg.querySelectorAll(".pr")) {
      c.style.opacity = Number(c.dataset.m) <= minuto ? "1" : "0.12";
    }
    grieta.mostrar((d) => d.minuto <= minuto);
  }

  function ponerMinuto(m) {
    minuto = Math.max(0, Math.min(TOPE, m));
    pintar();
  }

  function detenerBarrido() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  function barrer() {
    detenerBarrido();
    if (reducido) return ponerMinuto(TOPE);
    const t0 = performance.now();
    const paso = (t) => {
      const x = Math.min(1, (t - t0) / 1400);
      ponerMinuto(TOPE * (1 - Math.pow(1 - x, 3)));
      if (x < 1) raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
  }

  // Puntero: se arrastra desde cualquier punto de la esfera.
  function desdePuntero(e) {
    const r = svg.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const angulo = (Math.atan2(dx, -dy) * 180) / Math.PI;
    ponerMinuto(minutoDesdeAngulo(angulo, minuto));
  }
  let arrastrando = false;
  const alBajar = (e) => {
    detenerBarrido();
    arrastrando = true;
    svg.setPointerCapture(e.pointerId);
    reloj.focus({ preventScroll: true });
    desdePuntero(e);
  };
  const alMover = (e) => arrastrando && desdePuntero(e);
  const alSoltar = () => (arrastrando = false);
  svg.addEventListener("pointerdown", alBajar);
  svg.addEventListener("pointermove", alMover);
  svg.addEventListener("pointerup", alSoltar);
  svg.addEventListener("pointercancel", alSoltar);

  // Teclado: nunca anima.
  reloj.addEventListener("keydown", (e) => {
    const paso = { ArrowRight: 0.5, ArrowUp: 0.5, ArrowLeft: -0.5, ArrowDown: -0.5, PageUp: 5, PageDown: -5 }[e.key];
    if (e.key === "Home") ponerMinuto(0);
    else if (e.key === "End") ponerMinuto(TOPE);
    else if (paso != null) ponerMinuto(redondear(minuto) + paso);
    else return;
    detenerBarrido();
    e.preventDefault();
  });

  selLado.addEventListener("change", () => {
    datosDelLado();
    pintar();
  });
  selTramo.addEventListener("change", ligarMapa);
  q("[data-accion=barrido]").addEventListener("click", barrer);

  datosDelLado();
  pintar();
  if (!reducido) {
    ponerMinuto(0);
    const obs = new IntersectionObserver((es) => {
      if (es.some((x) => x.isIntersecting)) {
        obs.disconnect();
        barrer();
      }
    }, { threshold: 0.5 });
    obs.observe(reloj);
    limpiarEventos.push(() => obs.disconnect());
  }
}

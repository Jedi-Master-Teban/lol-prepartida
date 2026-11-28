/* Carga de datos, cabecera fija y navegación por pestañas (fragmento de URL).
   Orquesta las vistas: cada una expone render(container, datos). */

import { cargarDatos } from "./datos.js";
import * as vistaInicio from "./vistas/inicio.js";
import * as vistaPool from "./vistas/pool.js";
import * as vistaLinea from "./vistas/linea.js";
import * as vistaMuertes from "./vistas/muertes.js";
import * as vistaPartidas from "./vistas/partidas.js";
import { token } from "./tema.js";
import { filtrarPorCampeon } from "./calc.js";
import { montarGrieta, limpiar as limpiarGrieta } from "./vistas/grieta.js";
import { leerFiltro, escribirFiltro, montarFiltro } from "./filtro.js";

Chart.defaults.color = token("texto-suave");
Chart.defaults.borderColor = token("filete");
Chart.defaults.font.family = '"Archivo", system-ui, sans-serif';

const SECCIONES = ["inicio", "pool", "linea", "muertes", "partidas"];
const VISTAS = {
  inicio: vistaInicio,
  pool: vistaPool,
  linea: vistaLinea,
  muertes: vistaMuertes,
  partidas: vistaPartidas,
};

const cabecera = document.querySelector(".cabecera .contenido");
const nombreEl = document.querySelector(".nombre");
const rangoEl = document.querySelector(".rango");
const actualizadoEl = document.querySelector(".actualizado");
const errorEl = document.getElementById("error-carga");

let datos = null;
let filtroValor = "pool";
let controlFiltro = null;

export function obtenerDatos() {
  return datos;
}

function mostrarError(mensaje) {
  if (errorEl) {
    errorEl.textContent = mensaje;
    errorEl.style.display = "block";
  }
  console.error(mensaje);
}

const TIER_ESPANOL = {
  IRON: "Hierro",
  BRONZE: "Bronce",
  SILVER: "Plata",
  GOLD: "Oro",
  PLATINUM: "Platino",
  EMERALD: "Esmeralda",
  DIAMOND: "Diamante",
  MASTER: "Maestro",
  GRANDMASTER: "Gran Maestro",
  CHALLENGER: "Retador",
};

function renderCabecera(meta) {
  const jugador = meta.jugador;
  const tierTexto = jugador.tier ? TIER_ESPANOL[jugador.tier] || jugador.tier : "";
  const tierDivision = [tierTexto, jugador.division].filter(Boolean).join(" ");
  const partes = [tierDivision, jugador.lp != null ? `${jugador.lp} LP` : null].filter(Boolean);
  const rango = partes.length ? partes.join(" · ") : "Sin rango";
  nombreEl.textContent = `${jugador.game_name} #${jugador.tag_line}`;
  rangoEl.textContent = `${rango} · ${jugador.victorias} victorias, ${jugador.derrotas} derrotas`;
  const fecha = new Date(meta.generado).toLocaleString("es-ES", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  actualizadoEl.textContent = `Actualizado: ${fecha}`;
}

function seccionActiva() {
  const hash = location.hash.replace(/^#/, "") || "inicio";
  return SECCIONES.includes(hash) ? hash : "inicio";
}

/* Datos que reciben las vistas: las partidas ya filtradas (ninguna filtra por su cuenta). */
function datosFiltrados() {
  const partidas = filtrarPorCampeon(datos.partidas, filtroValor);
  const ids = new Set(partidas.map((p) => p.match_id));
  return {
    ...datos,
    partidas,
    muertes: datos.muertes.filter((m) => ids.has(m.match_id)),
    filtro: filtroValor,
    partidasTotales: datos.partidas,
  };
}

let vistaMontada = null;

function renderVista(activa) {
  if (vistaMontada && vistaMontada.destruir) vistaMontada.destruir();
  vistaMontada = null;
  limpiarGrieta();
  const vista = VISTAS[activa];
  const container = document.getElementById(`vista-${activa}`);
  if (vista && vista.render && container && datos) {
    const filtrados = datosFiltrados();
    if (filtrados.partidas.length === 0) {
      container.innerHTML = '<p class="vacio">Sin partidas para este filtro.</p>';
      return;
    }
    vista.render(container, filtrados);
    vistaMontada = vista;
  }
}

function cambiarFiltro(valor) {
  if (valor === filtroValor) return;
  filtroValor = valor;
  escribirFiltro(valor);
  controlFiltro.marcar(valor);
  renderVista(seccionActiva());
}

function navegar() {
  const activa = seccionActiva();
  SECCIONES.forEach((id) => {
    const el = document.getElementById(id);
    const link = document.querySelector(`.nav a[href="#${id}"]`);
    if (el) el.classList.toggle("activa", id === activa);
    if (link) link.classList.toggle("activa", id === activa);
  });
  document.body.dataset.seccion = activa;
  renderVista(activa);
  window.dispatchEvent(new CustomEvent("cambiaseccion", { detail: { seccion: activa } }));
}

async function init() {
  try {
    datos = await cargarDatos();
    renderCabecera(datos.meta);
  } catch (error) {
    mostrarError(
      "No se pudieron cargar los datos. Asegúrate de haber ejecutado `prepartida exportar`."
    );
    return;
  }

  const claves = datos.meta.perfil.pool.concat(datos.partidas.map((p) => p.campeon));
  filtroValor = leerFiltro(claves);
  montarGrieta(document.getElementById("grieta"), datos.meta.version_ddragon);
  controlFiltro = montarFiltro(document.getElementById("filtro"), datos, filtroValor, cambiarFiltro);

  window.addEventListener("hashchange", navegar);
  window.addEventListener("load", navegar);
  navegar();
}

init();

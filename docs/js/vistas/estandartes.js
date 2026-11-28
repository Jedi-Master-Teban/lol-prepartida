/* Estandartes de partidas (DESIGN.md, sección 4.4): las últimas 30 partidas colgadas de una barra.
   Largo = duración; muescas = muertes; rombos dorados = ítems completos. Exporta render y destruir. */

const ESCALA = 5; // px de viewBox por minuto
const ANCHO = 24;
const PASO = 36;
const BARRA = 18;
const MAX_MIN = 50;
const MARGEN = 84;

let temporizadores = [];

export function destruir() {
  temporizadores.forEach(clearTimeout);
  temporizadores = [];
}

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function fecha(iso) {
  return new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "short", timeZone: "UTC" }).replace(".", "").replace(" de ", " ");
}

/* alElegir(match_id) abre la fila de esa partida en la lista. */
export function render(contenedor, datos, alElegir) {
  destruir();
  const { partidas, muertes, compras, estaticos } = datos;
  const nombres = {};
  for (const info of Object.values(estaticos.campeones || {})) if (info.clave) nombres[info.clave] = info.nombre;
  const nombre = (c) => nombres[c] || c || "—";
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const ultimas = partidas.slice(-30); // de antigua a reciente
  const muertesPor = {};
  for (const m of muertes) (muertesPor[m.match_id] ||= []).push(m.minuto);

  const ancho = MARGEN + ultimas.length * PASO;
  const alto = BARRA + MAX_MIN * ESCALA + 16;
  const y14 = BARRA + 14 * ESCALA;

  const grupos = ultimas
    .map((p, i) => {
      const x = MARGEN + i * PASO;
      const largo = Math.min(MAX_MIN, p.duracion_min) * ESCALA;
      const forma = `M ${x} ${BARRA} H ${x + ANCHO} V ${BARRA + largo} L ${x + ANCHO / 2} ${BARRA + largo - 10} L ${x} ${BARRA + largo} Z`;
      const mm = (muertesPor[p.match_id] || []).filter((m) => m < MAX_MIN);
      const items = (compras[p.match_id] || []).filter((c) => c.minuto < p.duracion_min);
      const antes14 = mm.filter((m) => m < 14).length;
      const texto = `${p.victoria ? "Victoria" : "Derrota"} con ${nombre(p.campeon)} · contra ${nombre(p.rival)} · ${fecha(p.inicio)} · ${Math.round(p.duracion_min)} min · KDA ${p.asesinatos}/${p.muertes}/${p.asistencias} · ${antes14} muerte${antes14 === 1 ? "" : "s"} antes del 14 · Oro al 15 ${p.dif_oro_15 == null ? "—" : (p.dif_oro_15 > 0 ? "+" : p.dif_oro_15 < 0 ? "−" : "") + Math.abs(p.dif_oro_15)} · ${items.length} ítem${items.length === 1 ? "" : "s"} completo${items.length === 1 ? "" : "s"}`;
      return `
      <g class="estandarte ${p.victoria ? "gana" : "pierde"}" tabindex="0" role="button" data-id="${esc(p.match_id)}" data-texto="${esc(texto)}" aria-label="${esc(texto)}" style="--i:${i}">
        <g class="cuelga">
          <path class="tela" d="${forma}"/>
          ${mm.map((m) => `<line class="muesca" x1="${x + 2}" x2="${x + ANCHO - 2}" y1="${BARRA + m * ESCALA}" y2="${BARRA + m * ESCALA}"/>`).join("")}
          ${items.map((c) => `<path class="rombo" d="M ${x + ANCHO / 2} ${BARRA + c.minuto * ESCALA - 4} l 4 4 l -4 4 l -4 -4 Z"/>`).join("")}
          <circle class="ficha-c" cx="${x + ANCHO / 2}" cy="${BARRA + 14}" r="8"/>
          <text class="ficha-t" x="${x + ANCHO / 2}" y="${BARRA + 18}">${p.victoria ? "V" : "D"}</text>
        </g>
      </g>`;
    })
    .join("");

  contenedor.innerHTML = `
    <div class="estandartes">
      <p class="estandartes-detalle" aria-live="polite">Pasa el cursor o enfoca un estandarte para ver su partida.</p>
      <div class="estandartes-scroll">
        <svg viewBox="0 0 ${ancho} ${alto}" role="group" aria-label="Últimas ${ultimas.length} partidas">
          <rect class="barra-cuelga" x="${MARGEN - 8}" y="${BARRA - 6}" width="${ultimas.length * PASO + 8}" height="6" rx="3"/>
          <line class="linea-14" x1="${MARGEN - 8}" x2="${ancho}" y1="${y14}" y2="${y14}"/>
          <text class="rotulo-14" x="${MARGEN - 14}" y="${y14 + 4}">minuto 14</text>
          ${grupos}
        </svg>
      </div>
      <p class="nota">Largo = duración. Muescas = muertes. Rombos dorados = ítems completos. Del más antiguo (izquierda) al más reciente. Tocar uno abre su fila abajo.</p>
    </div>`;

  const svg = contenedor.querySelector("svg");
  const detalle = contenedor.querySelector(".estandartes-detalle");
  const todos = [...svg.querySelectorAll(".estandarte")];
  const resaltar = (g) => {
    svg.classList.toggle("hay-foco", !!g);
    todos.forEach((x) => x.classList.toggle("activo", x === g));
    if (g) detalle.textContent = g.dataset.texto;
  };
  for (const g of todos) {
    g.addEventListener("pointerenter", () => resaltar(g));
    g.addEventListener("pointerleave", () => resaltar(null));
    g.addEventListener("focus", () => resaltar(g));
    g.addEventListener("blur", () => resaltar(null));
    const elegir = () => alElegir && alElegir(g.dataset.id);
    g.addEventListener("click", elegir);
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        elegir();
      }
    });
  }

  // Caída en cascada: scaleY(0)→1 desde arriba, 280 ms, 20 ms entre cada uno.
  if (!reducido) {
    todos.forEach((g, i) => {
      const cuelga = g.querySelector(".cuelga");
      cuelga.animate(
        [{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }],
        { duration: 280, delay: i * 20, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "backwards" }
      );
    });
  }
}

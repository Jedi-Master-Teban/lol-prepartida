/* Escalera de rangos (DESIGN.md, sección 4.2): tres pilares verticales donde arriba es mejor.
   Peldaños = medianas de Plata, Oro y Diamante del rol de referencia. Exporta render y destruir. */

import {
  METRICAS_REFERENCIA,
  valoresDelRol,
  posicionEnPilar,
  rolDeReferenciaFiltrado,
  mayorBrecha,
} from "../calc.js";

const ALTO = 280; // px; debe coincidir con --alto en base.css
const TIERS = [["SILVER", "Plata"], ["GOLD", "Oro"], ["DIAMOND", "Diamante"]];
const ROL = { MIDDLE: "mid", BOTTOM: "ADC", TOP: "top", JUNGLE: "jungla", UTILITY: "soporte" };
const METAS = { cs_10: "meta_cs_10", muertes_14: "meta_muertes_14" };

const estado = { visto: false };
let observador = null;
let temporizadores = [];

export function destruir() {
  if (observador) observador.disconnect();
  observador = null;
  temporizadores.forEach(clearTimeout);
  temporizadores = [];
}

function formato(v, d, conSigno) {
  const t = Math.abs(v).toLocaleString("es-CO", { minimumFractionDigits: d, maximumFractionDigits: d });
  if (!conSigno) return v < 0 ? `−${t}` : t;
  return (v > 0 ? "+" : v < 0 ? "−" : "") + t;
}

function unir(nombres) {
  if (nombres.length <= 1) return nombres.join("");
  return nombres.slice(0, -1).join(", ") + " y " + nombres[nombres.length - 1];
}

function textoBrecha(m, valor, oro) {
  const mejor = m.mayorEsMejor ? valor >= oro : valor <= oro;
  if (mejor) return "mejor que Oro";
  const dif = formato(Math.abs(valor - oro), m.decimales, false);
  return m.mayorEsMejor ? `faltan ${dif}` : `sobran ${dif}`;
}

/* Prioridad de la partida: la métrica con mayor brecha frente a Oro (texto, sin consejos inventados). */
export function textoPrioridad(valores, oroRol) {
  const b = mayorBrecha(valores, oroRol);
  if (!b) return "Estás a la par o por encima de la mediana de Oro en las tres métricas.";
  const m = METRICAS_REFERENCIA.find((x) => x.clave === b.metrica);
  return `Para esta partida: ${m.titulo}`;
}

export function render(contenedor, datos) {
  destruir();
  const { partidas, referencias, meta } = datos;
  const sel = rolDeReferenciaFiltrado(partidas, referencias, meta.perfil);
  const rol = sel.rol;
  const rolTexto = ROL[rol] || rol;
  const valores = valoresDelRol(partidas, rol);
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!referencias?.rangos?.GOLD?.[rol]) {
    contenedor.innerHTML = '<p class="nota">No hay referencias de rangos para este rol.</p>';
    return;
  }

  const pilares = METRICAS_REFERENCIA.map((m) => {
    const peldanos = [];
    for (const [t, nombre] of TIERS) {
      const p = referencias.rangos[t]?.[rol]?.[m.clave];
      if (p && p.p50 != null) peldanos.push({ nombre, valor: p.p50 });
    }
    const oro = referencias.rangos.GOLD[rol][m.clave]?.p50;
    const metaVal = METAS[m.clave] ? meta.perfil[METAS[m.clave]] : null;
    const tu = valores[m.clave];
    const todos = [...peldanos.map((x) => x.valor), tu, metaVal].filter((v) => v != null);
    let min = Math.min(...todos);
    let max = Math.max(...todos);
    const margen = (max - min) * 0.12 || 1;
    return { m, peldanos, oro, metaVal, tu, ext: { min: min - margen, max: max + margen } };
  });

  contenedor.innerHTML = `
    <p class="prioridad">${textoPrioridad(valores, referencias.rangos.GOLD[rol])}</p>
    ${sel.sustituido ? `<p class="nota">No hay referencia de rangos para ${ROL[sel.pedido] || sel.pedido}; se muestran tus partidas de ${rolTexto}.</p>` : ""}
    <div class="pilares"></div>
    <button type="button" class="boton secundario" data-accion="repetir">Repetir la subida</button>`;
  const destino = contenedor.querySelector(".pilares");

  const marcadores = [];
  for (const P of pilares) {
    const { m, peldanos, oro, metaVal, tu, ext } = P;
    const alto = (v) => (posicionEnPilar(v, ext, m.mayorEsMejor) / 100) * ALTO;
    // Peldaños agrupados por valor y separados al menos 18 px.
    const grupos = [];
    for (const p of peldanos) {
      const g = grupos.find((x) => x.valor === p.valor);
      if (g) g.nombres.push(p.nombre);
      else grupos.push({ valor: p.valor, nombres: [p.nombre] });
    }
    grupos.sort((a, b) => alto(a.valor) - alto(b.valor));
    let previo = -Infinity;
    for (const g of grupos) {
      g.y = Math.max(alto(g.valor), previo + 30);
      previo = g.y;
    }

    const el = document.createElement("section");
    el.className = "pilar";
    el.setAttribute("aria-label", m.titulo);
    const muestra = valores.partidas < 10 ? " · muestra pequeña" : "";
    el.innerHTML = `
      <h3>${m.titulo}</h3>
      <p class="pilar-cabeza">${tu == null ? "sin datos" : `tú ${formato(tu, m.decimales, m.clave === "dif_oro_15")}`} · ${valores.partidas} partidas de ${rolTexto}${muestra}</p>
      <div class="pilar-pista" style="--alto:${ALTO}px">
        <div class="pilar-eje"></div>
        ${grupos
          .map(
            (g) => `<div class="peldano" style="bottom:${g.y}px"><i></i><span>${unir(g.nombres)} ${formato(g.valor, m.decimales, m.clave === "dif_oro_15")}</span></div>`
          )
          .join("")}
        ${
          metaVal != null
            ? `<div class="meta-linea" style="bottom:${alto(metaVal)}px"><span>tu meta ${formato(metaVal, m.decimales, false)}</span></div>`
            : ""
        }
        ${
          tu != null
            ? `<div class="tu-marca" data-alto="${alto(tu)}"><span>tú ${formato(tu, m.decimales, m.clave === "dif_oro_15")}</span><b aria-hidden="true">▶</b></div>
               ${
                 oro != null
                   ? `<div class="brecha ${alto(tu) > alto(oro) ? "sobre" : ""}" style="bottom:${Math.min(alto(tu), alto(oro))}px;height:${Math.abs(alto(oro) - alto(tu))}px"><span>${textoBrecha(m, tu, oro)}</span></div>`
                   : ""
               }`
            : ""
        }
      </div>`;
    destino.appendChild(el);
    marcadores.push(el);
  }

  function colocar(animar) {
    for (const el of marcadores) {
      const marca = el.querySelector(".tu-marca");
      const brecha = el.querySelector(".brecha");
      if (!marca) continue;
      marca.style.transition = animar ? "" : "none";
      marca.style.setProperty("--sube", marca.dataset.alto + "px");
      marca.classList.add("en-sitio");
      if (brecha) {
        brecha.style.transition = animar ? "" : "none";
        if (animar) {
          temporizadores.push(setTimeout(() => brecha.classList.add("visible"), 700));
        } else brecha.classList.add("visible");
      }
    }
  }

  function reiniciar() {
    for (const el of marcadores) {
      el.querySelector(".tu-marca")?.classList.remove("en-sitio");
      el.querySelector(".brecha")?.classList.remove("visible");
    }
    void destino.offsetWidth;
    temporizadores.forEach(clearTimeout);
    temporizadores = [];
    requestAnimationFrame(() => colocar(true));
  }

  contenedor.querySelector("[data-accion=repetir]").addEventListener("click", reiniciar);

  if (reducido || estado.visto) {
    colocar(false);
  } else {
    observador = new IntersectionObserver((entradas) => {
      if (entradas.some((e) => e.isIntersecting) && !estado.visto) {
        estado.visto = true;
        observador.disconnect();
        colocar(true);
      }
    }, { threshold: 0.4 });
    observador.observe(destino);
  }
}

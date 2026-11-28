import { describe, test } from "node:test";
import assert from "node:assert";
import {
  tasaAjustada,
  agrupar,
  resumen,
  tendencia,
  curvaPromedio,
  partidasDeHoy,
  aCoordenadaMapa,
  rolDeReferencia,
  valoresDelRol,
  brechaIqr,
  mayorBrecha,
  textoDistancia,
  posicionEnRegla,
  agruparMarcas,
  filtrarPorCampeon,
  rolDominante,
  rolDeReferenciaFiltrado,
  interpolarCurva,
  reflejarLado,
  muertesDelFiltro,
  apilarPorMedioMinuto,
  minutoDesdeAngulo,
  posicionEnPilar,
} from "./calc.js";

describe("tasaAjustada", () => {
  test("contrae hacia el 50 % con prior de 10", () => {
    assert.strictEqual(Math.round(tasaAjustada(2, 3) * 10) / 10, 53.8);
  });
  test("sin partidas da 50", () => {
    assert.strictEqual(tasaAjustada(0, 0), 50);
  });
  test("100 % de victorias con prior", () => {
    assert.strictEqual(Math.round(tasaAjustada(10, 10) * 10) / 10, 75);
  });
});

describe("agrupar", () => {
  const partidas = [
    { victoria: true, cs_10: 70, dif_oro_15: 100, muertes_14: 0 },
    { victoria: true, cs_10: 80, dif_oro_15: 200, muertes_14: 1 },
    { victoria: false, cs_10: 60, dif_oro_15: null, muertes_14: 3 },
  ];

  test("tasa de victorias del grupo", () => {
    const grupos = agrupar(partidas, () => "mismo");
    assert.strictEqual(grupos.length, 1);
    assert.strictEqual(grupos[0].partidas, 3);
    assert.strictEqual(grupos[0].victorias, 2);
    assert.strictEqual(grupos[0].tasa, 66.7);
  });

  test("los promedios ignoran null", () => {
    const grupos = agrupar(partidas, () => "mismo");
    assert.strictEqual(grupos[0].cs10, 70);
    assert.strictEqual(grupos[0].difOro15, 150);
    assert.ok(Math.abs(grupos[0].muertes14 - 1.33) < 0.01);
  });

  test("agrupa por clave de función", () => {
    const grupos = agrupar(partidas, (p) => (p.victoria ? "victoria" : "derrota"));
    assert.strictEqual(grupos.length, 2);
    const victoria = grupos.find((g) => g.clave === "victoria");
    const derrota = grupos.find((g) => g.clave === "derrota");
    assert.strictEqual(victoria.partidas, 2);
    assert.strictEqual(derrota.partidas, 1);
  });

  test("array vacío devuelve array vacío", () => {
    assert.deepStrictEqual(agrupar([], () => "x"), []);
  });
});

describe("resumen", () => {
  const partidas = [
    { victoria: true, cs_10: 70, dif_oro_15: 100, muertes_14: 0 },
    { victoria: false, cs_10: 80, dif_oro_15: -50, muertes_14: 2 },
    { victoria: true, cs_10: null, dif_oro_15: null, muertes_14: 1 },
  ];

  test("totales y promedios generales", () => {
    const r = resumen(partidas);
    assert.strictEqual(r.partidas, 3);
    assert.strictEqual(r.victorias, 2);
    assert.strictEqual(r.derrotas, 1);
    assert.strictEqual(r.tasa, 66.7);
    assert.strictEqual(r.cs10, 75);
    assert.strictEqual(r.difOro15, 25);
    assert.strictEqual(r.muertes14, 1);
  });

  test("porDetras15 y conDato15", () => {
    const r = resumen(partidas);
    assert.strictEqual(r.conDato15, 2);
    assert.strictEqual(r.porDetras15, 1);
  });

  test("array vacío", () => {
    const r = resumen([]);
    assert.strictEqual(r.partidas, 0);
    assert.strictEqual(r.victorias, 0);
    assert.strictEqual(r.tasa, 0);
    assert.strictEqual(r.cs10, null);
  });
});

describe("tendencia", () => {
  const partidas = [
    { cs_10: 10 }, { cs_10: 20 }, { cs_10: 30 }, { cs_10: 40 }, { cs_10: 50 },
    { cs_10: null }, { cs_10: 70 },
  ];

  test("media móvil ignorando null", () => {
    const t = tendencia(partidas, "cs_10", 3);
    assert.strictEqual(t.length, 7);
    assert.strictEqual(t[0], 10);
    assert.strictEqual(t[1], 15);
    assert.strictEqual(t[2], 20);
    assert.strictEqual(t[5], 45); // (40 + 50 + null) / 2
    assert.strictEqual(t[6], 60); // (50 + null + 70) / 2
  });
});

describe("curvaPromedio", () => {
  const curvas = {
    A: { oro: [100, 200, 300], cs: [0, 5, 10], dif_oro: [0, 10, 20] },
    B: { oro: [150, null, 350], cs: [2, 7, 12], dif_oro: [0, null, 25] },
  };

  test("promedio por minuto entre partidas", () => {
    const c = curvaPromedio(curvas, ["A", "B"], "oro", 2);
    assert.deepStrictEqual(c, [125, 200, 325]);
  });

  test("hastaMinuto limita el rango", () => {
    const c = curvaPromedio(curvas, ["A"], "cs", 1);
    assert.deepStrictEqual(c, [0, 5]);
  });
});

describe("partidasDeHoy", () => {
  const partidas = [
    { dia_sesion: "2026-11-16", campeon: "Ahri" },
    { dia_sesion: "2026-11-15", campeon: "Sylas" },
  ];
  const perfil = { desfase_horas: 10 };

  test("filtra por dia de sesion", () => {
    const ahora = new Date(Date.UTC(2026, 10, 16, 12, 0, 0)); // 16 nov 12:00 UTC
    const hoy = partidasDeHoy(partidas, perfil, ahora);
    assert.strictEqual(hoy.length, 1);
    assert.strictEqual(hoy[0].campeon, "Ahri");
  });
});

describe("aCoordenadaMapa", () => {
  test("origen abajo a la izquierda", () => {
    assert.deepStrictEqual(aCoordenadaMapa(0, 0), { izquierda: 0, arriba: 100 });
  });
  test("esquina opuesta", () => {
    const c = aCoordenadaMapa(14870, 14980);
    assert.strictEqual(c.izquierda, 100);
    assert.strictEqual(c.arriba, 0);
  });
});


// --- R05: referencias por rango ---

const REF = {
  observaciones: 578,
  cs_10: { p25: 57, p50: 65, p75: 75 },
  dif_oro_15: { p25: -958, p50: 0, p75: 958 },
  muertes_14: { p25: 1, p50: 2, p75: 3 },
};

describe("rolDeReferencia", () => {
  test("usa el rol principal del perfil", () => {
    assert.strictEqual(rolDeReferencia({ rol_principal: "BOTTOM" }), "BOTTOM");
  });
  test("sin rol principal usa MIDDLE", () => {
    assert.strictEqual(rolDeReferencia({}), "MIDDLE");
  });
});

describe("valoresDelRol", () => {
  const partidas = [
    { posicion: "MIDDLE", cs_10: 60, dif_oro_15: -100, muertes_14: 2, victoria: true },
    { posicion: "MIDDLE", cs_10: 50, dif_oro_15: null, muertes_14: 4, victoria: false },
    { posicion: "BOTTOM", cs_10: 90, dif_oro_15: 500, muertes_14: 0, victoria: true },
  ];
  test("promedia solo las partidas del rol", () => {
    const v = valoresDelRol(partidas, "MIDDLE");
    assert.strictEqual(v.partidas, 2);
    assert.strictEqual(v.cs_10, 55);
    assert.strictEqual(v.dif_oro_15, -100);
    assert.strictEqual(v.muertes_14, 3);
  });
  test("sin partidas del rol devuelve nulos", () => {
    const v = valoresDelRol(partidas, "TOP");
    assert.strictEqual(v.partidas, 0);
    assert.strictEqual(v.cs_10, null);
  });
});

describe("brechaIqr", () => {
  test("CS por debajo de la mediana es brecha positiva", () => {
    // (65 - 56) / (75 - 57) = 0.5
    assert.strictEqual(brechaIqr(56, REF.cs_10, true), 0.5);
  });
  test("muertes por encima de la mediana es brecha positiva", () => {
    // (3 - 2) / (3 - 1) = 0.5
    assert.strictEqual(brechaIqr(3, REF.muertes_14, false), 0.5);
  });
  test("mejor que la mediana es brecha negativa", () => {
    assert.ok(brechaIqr(80, REF.cs_10, true) < 0);
  });
  test("sin dispersión o sin valor devuelve null", () => {
    assert.strictEqual(brechaIqr(10, { p25: 5, p50: 5, p75: 5 }, true), null);
    assert.strictEqual(brechaIqr(null, REF.cs_10, true), null);
  });
});

describe("mayorBrecha", () => {
  test("elige la métrica más desfavorable", () => {
    const tu = { cs_10: 56, dif_oro_15: -958, muertes_14: 2.5 };
    // cs: 0.5; oro: 958/1916 = 0.5; muertes: 0.25 -> empate cs/oro, gana el primero
    const b = mayorBrecha(tu, REF);
    assert.strictEqual(b.metrica, "cs_10");
    assert.strictEqual(b.brecha, 0.5);
  });
  test("oro como peor brecha", () => {
    const b = mayorBrecha({ cs_10: 64, dif_oro_15: -1916, muertes_14: 2 }, REF);
    assert.strictEqual(b.metrica, "dif_oro_15");
    assert.strictEqual(b.brecha, 1);
  });
  test("si todo está a la par o mejor devuelve null", () => {
    assert.strictEqual(mayorBrecha({ cs_10: 70, dif_oro_15: 100, muertes_14: 1 }, REF), null);
  });
});

describe("textoDistancia", () => {
  test("CS por debajo: te faltan", () => {
    assert.strictEqual(textoDistancia(52, 65, true, 1), "te faltan 13.0");
  });
  test("CS por encima: le sacas", () => {
    assert.strictEqual(textoDistancia(70, 65, true, 1), "le sacas 5.0");
  });
  test("muertes por encima: te sobran", () => {
    assert.strictEqual(textoDistancia(3.25, 2, false, 2), "te sobran 1.25");
  });
  test("igual a la mediana", () => {
    assert.strictEqual(textoDistancia(65, 65, true, 1), "en la mediana");
  });
});

describe("posicionEnRegla", () => {
  test("escala lineal entre mínimo y máximo, en porcentaje", () => {
    assert.strictEqual(posicionEnRegla(50, 0, 100), 50);
    assert.strictEqual(posicionEnRegla(0, 0, 100), 0);
  });
  test("recorta fuera del rango", () => {
    assert.strictEqual(posicionEnRegla(150, 0, 100), 100);
    assert.strictEqual(posicionEnRegla(-5, 0, 100), 0);
  });
});

describe("agruparMarcas", () => {
  const sep = (v) => ({ valor: v });
  test("valores iguales se funden en una sola marca con todos los nombres", () => {
    const g = agruparMarcas(
      [{ nombre: "Plata", valor: 2 }, { nombre: "Oro", valor: 2 }, { nombre: "Diamante", valor: 2 }],
      0, 10
    );
    assert.strictEqual(g.length, 1);
    assert.strictEqual(g[0].texto, "Plata · Oro · Diamante");
    assert.strictEqual(g[0].valor, 2);
    assert.strictEqual(g[0].fila, 0);
  });
  test("valores lejanos quedan separados y en la misma fila", () => {
    const g = agruparMarcas(
      [{ nombre: "Plata", valor: 10 }, { nombre: "Oro", valor: 50 }, { nombre: "Diamante", valor: 90 }],
      0, 100
    );
    assert.deepStrictEqual(g.map((x) => x.texto), ["Plata", "Oro", "Diamante"]);
    assert.deepStrictEqual(g.map((x) => x.fila), [0, 0, 0]);
  });
  test("valores cercanos pero distintos alternan de fila para no tapar la etiqueta", () => {
    const g = agruparMarcas(
      [{ nombre: "Plata", valor: 64 }, { nombre: "Oro", valor: 66 }, { nombre: "Diamante", valor: 75 }],
      40, 90, 12
    );
    assert.strictEqual(g.length, 3);
    assert.notStrictEqual(g[0].fila, g[1].fila);
  });
  test("ordena por valor y descarta los nulos", () => {
    const g = agruparMarcas(
      [{ nombre: "Diamante", valor: 9 }, { nombre: "Plata", valor: null }, { nombre: "Oro", valor: 1 }],
      0, 10
    );
    assert.deepStrictEqual(g.map((x) => x.texto), ["Oro", "Diamante"]);
  });
});

/* --- Rediseño «Estandarte» (E02) --- */

describe("filtrarPorCampeon", () => {
  const ps = [
    { campeon: "Ahri", en_pool: true },
    { campeon: "Sylas", en_pool: true },
    { campeon: "Jinx", en_pool: false },
  ];
  test("pool deja solo las del pool", () => {
    assert.strictEqual(filtrarPorCampeon(ps, "pool").length, 2);
  });
  test("ausente equivale a pool", () => {
    assert.strictEqual(filtrarPorCampeon(ps, undefined).length, 2);
  });
  test("todas deja todas", () => {
    assert.strictEqual(filtrarPorCampeon(ps, "todas").length, 3);
  });
  test("una clave deja solo ese campeón", () => {
    assert.deepStrictEqual(filtrarPorCampeon(ps, "Ahri").map((p) => p.campeon), ["Ahri"]);
  });
  test("una clave fuera del pool también filtra", () => {
    assert.strictEqual(filtrarPorCampeon(ps, "Jinx").length, 1);
  });
});

describe("rolDominante", () => {
  test("el rol más jugado", () => {
    const ps = [{ posicion: "MIDDLE" }, { posicion: "BOTTOM" }, { posicion: "MIDDLE" }];
    assert.strictEqual(rolDominante(ps), "MIDDLE");
  });
  test("empate: el que apareció primero", () => {
    const ps = [{ posicion: "BOTTOM" }, { posicion: "MIDDLE" }];
    assert.strictEqual(rolDominante(ps), "BOTTOM");
  });
  test("ignora posiciones vacías", () => {
    assert.strictEqual(rolDominante([{ posicion: "" }, { posicion: null }]), null);
  });
  test("sin partidas es null", () => {
    assert.strictEqual(rolDominante([]), null);
  });
});

describe("rolDeReferenciaFiltrado", () => {
  const refs = { rangos: { GOLD: { MIDDLE: {}, BOTTOM: {} }, SILVER: { MIDDLE: {} } } };
  const perfil = { rol_principal: "MIDDLE" };
  test("usa el rol dominante si hay referencia", () => {
    const r = rolDeReferenciaFiltrado([{ posicion: "BOTTOM" }], refs, perfil);
    assert.deepStrictEqual(r, { rol: "BOTTOM", sustituido: false, pedido: "BOTTOM" });
  });
  test("sin referencia para el rol usa el principal y lo avisa", () => {
    const r = rolDeReferenciaFiltrado([{ posicion: "TOP" }], refs, perfil);
    assert.deepStrictEqual(r, { rol: "MIDDLE", sustituido: true, pedido: "TOP" });
  });
  test("sin partidas usa el principal sin aviso", () => {
    const r = rolDeReferenciaFiltrado([], refs, perfil);
    assert.deepStrictEqual(r, { rol: "MIDDLE", sustituido: false, pedido: null });
  });
});

describe("interpolarCurva", () => {
  test("minuto entero devuelve el valor", () => {
    assert.strictEqual(interpolarCurva([0, 10, 20], 1), 10);
  });
  test("minuto fraccionario interpola", () => {
    assert.strictEqual(interpolarCurva([0, 10, 20], 1.5), 15);
  });
  test("null en un extremo usa el otro", () => {
    assert.strictEqual(interpolarCurva([0, null, 20], 0.5), 0);
    assert.strictEqual(interpolarCurva([0, null, 20], 1.5), 20);
  });
  test("ambos extremos null da null", () => {
    assert.strictEqual(interpolarCurva([null, null, 5], 0.5), null);
  });
  test("fuera de rango se fija al borde", () => {
    assert.strictEqual(interpolarCurva([4, 8], 9), 8);
    assert.strictEqual(interpolarCurva([4, 8], -2), 4);
  });
  test("curva vacía o ausente da null", () => {
    assert.strictEqual(interpolarCurva([], 1), null);
    assert.strictEqual(interpolarCurva(undefined, 1), null);
  });
});

describe("reflejarLado", () => {
  test("el lado azul no cambia", () => {
    assert.deepStrictEqual(reflejarLado(100, 200, "azul"), { x: 100, y: 200 });
  });
  test("el lado rojo se refleja", () => {
    assert.deepStrictEqual(reflejarLado(100, 200, "rojo"), { x: 14770, y: 14780 });
  });
});

describe("muertesDelFiltro", () => {
  const partidas = [
    { match_id: "A", victoria: true, lado: "azul" },
    { match_id: "B", victoria: false, lado: "rojo" },
  ];
  const muertes = [
    { match_id: "A", minuto: 3, x: 1, y: 2 },
    { match_id: "B", minuto: 10, x: 3, y: 4 },
    { match_id: "C", minuto: 5, x: 5, y: 6 },
    { match_id: "A", minuto: 20, x: 7, y: 8 },
  ];
  test("solo muertes de las partidas filtradas", () => {
    assert.strictEqual(muertesDelFiltro(muertes, partidas).length, 3);
  });
  test("añade victoria y lado de su partida", () => {
    const r = muertesDelFiltro(muertes, partidas)[1];
    assert.strictEqual(r.victoria, false);
    assert.strictEqual(r.lado, "rojo");
  });
  test("hastaMinuto es inclusivo", () => {
    assert.strictEqual(muertesDelFiltro(muertes, partidas, 10).length, 2);
    assert.strictEqual(muertesDelFiltro(muertes, partidas, 9.9).length, 1);
  });
  test("no modifica las muertes originales", () => {
    muertesDelFiltro(muertes, partidas);
    assert.strictEqual(muertes[0].victoria, undefined);
  });
});

describe("apilarPorMedioMinuto", () => {
  test("cada muerte lleva su medio minuto y su índice de pila", () => {
    const ms = [{ minuto: 3.1 }, { minuto: 3.4 }, { minuto: 3.6 }, { minuto: 8 }];
    const r = apilarPorMedioMinuto(ms, 30);
    assert.deepStrictEqual(r.map((e) => [e.medio, e.pila]), [[3, 0], [3, 1], [3.5, 0], [8, 0]]);
  });
  test("las muertes desde el límite no entran", () => {
    const r = apilarPorMedioMinuto([{ minuto: 29.9 }, { minuto: 30 }, { minuto: 41 }], 30);
    assert.strictEqual(r.length, 1);
  });
  test("conserva la muerte original", () => {
    const m = { minuto: 1, x: 9 };
    assert.strictEqual(apilarPorMedioMinuto([m], 30)[0].muerte, m);
  });
});

describe("minutoDesdeAngulo", () => {
  test("arriba es 0, derecha 7,5, abajo 15, izquierda 22,5", () => {
    assert.strictEqual(minutoDesdeAngulo(0, 0), 0);
    assert.strictEqual(minutoDesdeAngulo(90, 5), 7.5);
    assert.strictEqual(minutoDesdeAngulo(180, 15), 15);
    assert.strictEqual(minutoDesdeAngulo(270, 20), 22.5);
  });
  test("pasar del 30 al 0 se queda en 30", () => {
    assert.strictEqual(minutoDesdeAngulo(10, 29), 30);
  });
  test("pasar del 0 al 30 se queda en 0", () => {
    assert.strictEqual(minutoDesdeAngulo(350, 1), 0);
  });
  test("un salto grande lejos de los extremos no se corrige", () => {
    assert.strictEqual(minutoDesdeAngulo(180, 5), 15);
  });
  test("acepta ángulos negativos y mayores de 360", () => {
    assert.strictEqual(minutoDesdeAngulo(-90, 20), 22.5);
    assert.strictEqual(minutoDesdeAngulo(450, 5), 7.5);
  });
});

describe("posicionEnPilar", () => {
  test("mayor es mejor: el máximo queda arriba (100)", () => {
    assert.strictEqual(posicionEnPilar(10, { min: 0, max: 10 }, true), 100);
    assert.strictEqual(posicionEnPilar(0, { min: 0, max: 10 }, true), 0);
  });
  test("menor es mejor: el mínimo queda arriba", () => {
    assert.strictEqual(posicionEnPilar(0, { min: 0, max: 10 }, false), 100);
    assert.strictEqual(posicionEnPilar(2.5, { min: 0, max: 10 }, false), 75);
  });
  test("fuera de rango se fija a 0–100", () => {
    assert.strictEqual(posicionEnPilar(50, { min: 0, max: 10 }, true), 100);
    assert.strictEqual(posicionEnPilar(-5, { min: 0, max: 10 }, true), 0);
  });
  test("null da null y extremos iguales dan 50", () => {
    assert.strictEqual(posicionEnPilar(null, { min: 0, max: 10 }, true), null);
    assert.strictEqual(posicionEnPilar(3, { min: 3, max: 3 }, true), 50);
  });
});

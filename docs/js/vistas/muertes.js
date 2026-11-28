/* Vista Muertes (DESIGN.md, sección 5): ¿Dónde y cuándo muero? Reloj enlazado con La Grieta. */

import * as reloj from "./reloj.js";

export function destruir() {
  reloj.destruir();
}

export function render(contenedor, datos) {
  reloj.render(contenedor, datos);
}

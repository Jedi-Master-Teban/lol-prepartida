"""Perfil de una composicion de campeones y contraste entre dos equipos.

Funciones puras: sin archivos, sin red y sin base de datos.
"""

from __future__ import annotations

_ESCALA_ORDEN = ("temprano", "medio", "tardio")


def _es_conocido(ficha: dict) -> bool:
    """Un campéon es conocido solo si tiene ficha y verificado es True."""
    return ficha is not None and ficha.get("verificado") is True


def _valor_numerico(valor) -> int:
    """Devuelve el valor numerico o 0 si no lo es (incluido "" y bool)."""
    if isinstance(valor, bool):
        return 0
    if isinstance(valor, (int, float)):
        return int(valor)
    return 0


def _sumas_dano(fichas_conocidas: dict[str, dict]) -> tuple[float, float]:
    """Suma de daño físico y mágico de las fichas conocidas."""
    fisico = 0.0
    magico = 0.0
    for ficha in fichas_conocidas.values():
        dano = ficha.get("dano")
        if dano == "fisico":
            fisico += 1.0
        elif dano == "magico":
            magico += 1.0
        elif dano == "mixto":
            fisico += 0.5
            magico += 0.5
    return fisico, magico


def _escala_dominante(fichas_conocidas: dict[str, dict]) -> str:
    """La escala mas repetida entre conocidos; empate gana el orden temprano, medio, tardio."""
    conteos: dict[str, int] = {}
    for ficha in fichas_conocidas.values():
        escala = ficha.get("escala")
        if escala:
            conteos[escala] = conteos.get(escala, 0) + 1
    if not conteos:
        return ""
    mejor_escala = ""
    mejor_conteo = -1
    for escala in _ESCALA_ORDEN:
        conteo = conteos.get(escala, 0)
        if conteo > mejor_conteo:
            mejor_conteo = conteo
            mejor_escala = escala
    return mejor_escala


def _arquetipos(fichas_conocidas: dict[str, dict]) -> list[str]:
    """Arquetipos sin repetir, sin vacíos y ordenados alfabeticamente."""
    vistos = set()
    resultado = []
    for ficha in fichas_conocidas.values():
        arquetipo = ficha.get("arquetipo")
        if arquetipo and arquetipo not in vistos:
            vistos.add(arquetipo)
            resultado.append(arquetipo)
    resultado.sort()
    return resultado


def perfil_equipo(campeones: list[str], fichas: dict[str, dict]) -> dict:
    """Resumen de un equipo: proporciones de daño, enganche, control, escala y arquetipos."""
    fichas_conocidas: dict[str, dict] = {}
    desconocidos: list[str] = []
    for campeon in campeones:
        ficha = fichas.get(campeon)
        if _es_conocido(ficha):
            fichas_conocidas[campeon] = ficha
        else:
            desconocidos.append(campeon)

    n_conocidos = len(fichas_conocidas)
    suma_fisico, suma_magico = _sumas_dano(fichas_conocidas)
    if n_conocidos:
        prop_fisico = round(suma_fisico / n_conocidos, 6)
        prop_magico = round(suma_magico / n_conocidos, 6)
    else:
        prop_fisico = 0.0
        prop_magico = 0.0

    enganche_total = sum(_valor_numerico(f.get("enganche")) for f in fichas_conocidas.values())
    control_total = sum(_valor_numerico(f.get("control")) for f in fichas_conocidas.values())
    escala_dominante = _escala_dominante(fichas_conocidas)
    arquetipos = _arquetipos(fichas_conocidas)
    n_cuerpo = sum(1 for f in fichas_conocidas.values() if f.get("alcance") == "cuerpo")

    return {
        "prop_fisico": prop_fisico,
        "prop_magico": prop_magico,
        "enganche_total": enganche_total,
        "control_total": control_total,
        "escala_dominante": escala_dominante,
        "arquetipos": arquetipos,
        "n_cuerpo": n_cuerpo,
        "n_conocidos": n_conocidos,
        "desconocidos": desconocidos,
    }


def contraste(aliado: dict, enemigo: dict) -> dict:
    """Diferencias de daño, enganche, control, escala y tipo de daño del enemigo."""
    dif_enganche = aliado["enganche_total"] - enemigo["enganche_total"]
    dif_control = aliado["control_total"] - enemigo["control_total"]

    if aliado["enganche_total"] > enemigo["enganche_total"]:
        mas_enganche = "aliado"
    elif aliado["enganche_total"] < enemigo["enganche_total"]:
        mas_enganche = "enemigo"
    else:
        mas_enganche = "igual"

    if aliado["control_total"] > enemigo["control_total"]:
        mas_control = "aliado"
    elif aliado["control_total"] < enemigo["control_total"]:
        mas_control = "enemigo"
    else:
        mas_control = "igual"

    escala_aliado = aliado["escala_dominante"]
    escala_enemigo = enemigo["escala_dominante"]
    if escala_aliado == "" or escala_enemigo == "" or escala_aliado == escala_enemigo:
        mejor_escala = "igual"
    else:
        pos_aliado = _ESCALA_ORDEN.index(escala_aliado) if escala_aliado in _ESCALA_ORDEN else -1
        pos_enemigo = _ESCALA_ORDEN.index(escala_enemigo) if escala_enemigo in _ESCALA_ORDEN else -1
        if pos_aliado > pos_enemigo:
            mejor_escala = "aliado"
        elif pos_aliado < pos_enemigo:
            mejor_escala = "enemigo"
        else:
            mejor_escala = "igual"

    enemigo_casi_todo_fisico = enemigo["prop_fisico"] >= 0.7
    enemigo_casi_todo_magico = enemigo["prop_magico"] >= 0.7
    enemigo_un_tipo_dano = enemigo_casi_todo_fisico or enemigo_casi_todo_magico

    return {
        "dif_enganche": dif_enganche,
        "dif_control": dif_control,
        "mas_enganche": mas_enganche,
        "mas_control": mas_control,
        "mejor_escala": mejor_escala,
        "enemigo_casi_todo_fisico": enemigo_casi_todo_fisico,
        "enemigo_casi_todo_magico": enemigo_casi_todo_magico,
        "enemigo_un_tipo_dano": enemigo_un_tipo_dano,
    }


def construir_contexto(aliados: list[str], enemigos: list[str], fichas: dict[str, dict]) -> dict:
    """Contexto completo: perfiles de ambos equipos y su contraste."""
    perfil_aliado = perfil_equipo(aliados, fichas)
    perfil_enemigo = perfil_equipo(enemigos, fichas)
    return {
        "aliado": perfil_aliado,
        "enemigo": perfil_enemigo,
        "contraste": contraste(perfil_aliado, perfil_enemigo),
    }

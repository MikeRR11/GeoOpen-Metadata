"""Perfil de la organización: lo que no cambia de un producto a otro.

Se guarda como JSON en la carpeta del usuario (%USERPROFILE%/.metadatos-orto/perfil.json)
o en la carpeta indicada por la variable de entorno METADATOS_ORTO_DATOS.
"""
from __future__ import annotations

import json
import os
from pathlib import Path

# Campos del formulario que pertenecen al producto y por eso no se guardan en el perfil.
CAMPOS_DE_PRODUCTO = {
    "raster", "limite", "capa_limite", "departamento", "municipio", "centro_poblado",
    "fecha_vuelo", "fecha_vuelo_fin", "nubes", "escala", "nombre_producto", "titulo", "resumen", "declaracion_calidad",
    "fecha_creacion", "fecha_publicacion", "fecha_revision", "fecha_metadato", "nombres_bandas",
    "ciclos_compresion", "informes", "forzar_miniatura", "enlace_descarga",
    "gdb", "proyecto", "tipo_proyecto", "anio_captura", "compilacion_toponimica", "curva_indice", "curva_intermedia", "puntos_lidar",
}


def carpeta_datos() -> Path:
    return Path(os.environ.get("METADATOS_ORTO_DATOS") or Path.home() / ".metadatos-orto")


def ruta_perfil() -> Path:
    return carpeta_datos() / "perfil.json"


def cargar() -> dict:
    try:
        return json.loads(ruta_perfil().read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def guardar(datos: dict) -> Path:
    limpio = {k: v for k, v in datos.items() if k not in CAMPOS_DE_PRODUCTO}
    ruta = ruta_perfil()
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(json.dumps(limpio, ensure_ascii=False, indent=2), encoding="utf-8")
    return ruta


# ------------------------------------------------------------------ libreta de contactos
def ruta_contactos() -> Path:
    return carpeta_datos() / "contactos.json"


def clave_contacto(c: dict) -> str:
    """Cómo se reconoce un contacto en la lista: organización y, si la hay, la persona."""
    return " · ".join(t for t in (str(c.get(k) or "").strip() for k in ("organizacion", "persona")) if t)


def cargar_contactos() -> list[dict]:
    try:
        datos = json.loads(ruta_contactos().read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return []
    return [c for c in datos if isinstance(c, dict) and clave_contacto(c)] if isinstance(datos, list) else []


def _escribir_contactos(lista: list[dict]) -> list[dict]:
    lista = sorted(lista, key=lambda c: clave_contacto(c).lower())
    ruta = ruta_contactos()
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(json.dumps(lista, ensure_ascii=False, indent=2), encoding="utf-8")
    return lista


def guardar_contacto(contacto: dict) -> list[dict]:
    """Agrega el contacto o reemplaza el que tenga la misma organización y persona."""
    if not str(contacto.get("organizacion") or "").strip():
        raise ValueError("Escriba el nombre de la organización antes de guardar el contacto.")
    clave = clave_contacto(contacto)
    return _escribir_contactos([c for c in cargar_contactos() if clave_contacto(c) != clave] + [contacto])


def quitar_contacto(clave: str) -> list[dict]:
    """Saca un contacto de la libreta."""
    return _escribir_contactos([c for c in cargar_contactos() if clave_contacto(c) != clave])


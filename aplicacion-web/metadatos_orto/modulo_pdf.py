"""Módulo independiente: genera el PDF de metadatos ISO 19139 ya existentes (no regenera el XML).

Uso desde la terminal:
    python -m metadatos_orto.modulo_pdf registro.xml [--insumo orto.tif]
    python -m metadatos_orto.modulo_pdf carpeta_con_xml
El PDF queda junto a cada XML, con el mismo nombre.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

from lxml import etree

from .pdf import NS, generar_pdf
from .pdf_gdb import generar_pdf as generar_pdf_gdb
from .productos import gdb as prod_gdb
from .raster import leer_raster


class ErrorPdf(ValueError):
    pass


def pdf_desde_xml(ruta_xml: str | Path, insumo: str = "") -> dict:
    """Escribe el PDF junto al XML. `insumo` (ráster o GDB) es opcional y agrega sus propiedades."""
    archivo = Path(ruta_xml)
    if archivo.suffix.lower() != ".xml" or not archivo.is_file():
        raise ErrorPdf("Indique la ruta de un archivo XML existente.")
    contenido = archivo.read_bytes()
    try:
        raiz = etree.fromstring(contenido)
    except etree.XMLSyntaxError as e:
        raise ErrorPdf(f"El XML está mal formado: {e}") from e
    if not raiz.tag.endswith("}MD_Metadata"):
        raise ErrorPdf("El archivo no es un metadato ISO 19139 (la raíz no es gmd:MD_Metadata).")
    vectorial = bool(raiz.xpath(".//gmd:spatialRepresentationType/gmd:MD_SpatialRepresentationTypeCode"
                                "[@codeListValue='vector']", namespaces=NS))
    advertencias, datos = [], None
    if insumo.strip():
        leer = prod_gdb.leer_gdb if vectorial else leer_raster
        try:
            datos = leer(insumo.strip())
        except (ValueError, OSError) as e:
            raise ErrorPdf(str(e)) from e
    elif vectorial:
        advertencias.append("No se indicó la GDB: el PDF no incluye su extensión en el sistema de coordenadas.")
    else:
        advertencias.append("No se indicó el ráster: el PDF no incluye sus propiedades "
                            "ni la extensión en su sistema de coordenadas.")
    nombre = raiz.xpath("string(.//gmd:graphicOverview/gmd:MD_BrowseGraphic/gmd:fileName/gco:CharacterString)",
                        namespaces=NS).strip()
    candidatas = [archivo.parent / Path(nombre).name] if nombre else []
    candidatas.append(archivo.with_name(f"{archivo.stem}_miniatura.png"))
    miniatura = next((c for c in candidatas if c.is_file() and c.suffix.lower() in {".png", ".jpg", ".jpeg"}), None)
    escribir = generar_pdf_gdb if vectorial else generar_pdf
    try:
        ruta_pdf = escribir(contenido, archivo.with_suffix(".pdf"), datos, miniatura)
    except PermissionError as e:
        raise ErrorPdf("No se pudo escribir el PDF: ciérrelo si está abierto en otro programa.") from e
    return {"ruta_pdf": str(ruta_pdf), "advertencias": advertencias, "con_miniatura": miniatura is not None}


def pdf_en_lote(ruta: str | Path, insumo: str = "") -> list[dict]:
    """Un XML o todos los de una carpeta. El fallo de uno no detiene a los demás."""
    origen = Path(ruta)
    if origen.is_dir():
        archivos = sorted(origen.glob("*.xml"))
        if not archivos:
            raise ErrorPdf("La carpeta no contiene archivos XML.")
        if insumo.strip():
            raise ErrorPdf("El insumo corresponde a un solo XML: déjelo vacío al procesar una carpeta.")
    elif origen.is_file():
        archivos = [origen]
    else:
        raise ErrorPdf("Indique un archivo XML o una carpeta que exista.")
    resultados = []
    for archivo in archivos:
        try:
            resultados.append({"ruta_xml": str(archivo), "error": None, **pdf_desde_xml(archivo, insumo)})
        except Exception as e:  # un registro defectuoso se informa y se sigue con el resto
            resultados.append({"ruta_xml": str(archivo), "error": str(e), "ruta_pdf": None, "advertencias": []})
    return resultados


def main(argumentos: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(prog="python -m metadatos_orto.modulo_pdf", description="PDF de metadatos ISO 19139.")
    p.add_argument("ruta", help="archivo XML o carpeta con XML")
    p.add_argument("--insumo", default="", help="ráster o GDB del metadato (solo con un XML)")
    a = p.parse_args(argumentos)
    try:
        resultados = pdf_en_lote(a.ruta, a.insumo)
    except ErrorPdf as e:
        print(f"Error: {e}", file=sys.stderr)
        return 2
    for r in resultados:
        print(f"ERROR  {r['ruta_xml']}: {r['error']}" if r["error"] else f"PDF    {r['ruta_pdf']}")
    return 1 if any(r["error"] for r in resultados) else 0


if __name__ == "__main__":
    sys.exit(main())

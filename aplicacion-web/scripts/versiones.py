"""Lista las versiones instaladas de las dependencias de la aplicación, para fijarlas en requirements.txt.

Uso (en un entorno donde se instalaron las dependencias sin versión y pasaron las pruebas):
    .venv\\Scripts\\python scripts\\versiones.py fastapi uvicorn rasterio pyproj shapely pyogrio lxml numpy pillow reportlab
Imprime `paquete==versión` de esos paquetes y de todo lo que necesitan, con el Python mínimo de cada uno.
"""
from __future__ import annotations

import re
import sys
from importlib.metadata import PackageNotFoundError, distribution

from packaging.markers import default_environment
from packaging.requirements import Requirement


def cierre(paquetes: list[str]) -> dict[str, tuple[str, str, str]]:
    vistos: dict[str, tuple[str, str, str]] = {}
    pendientes, entorno = list(paquetes), default_environment()
    while pendientes:
        nombre = pendientes.pop()
        clave = re.sub(r"[-_.]+", "-", nombre).lower()
        if clave in vistos:
            continue
        try:
            d = distribution(nombre)
        except PackageNotFoundError:
            continue
        vistos[clave] = (d.metadata["Name"], d.version, d.metadata.get("Requires-Python") or "")
        for r in d.requires or []:
            req = Requirement(r)
            if req.marker is None or req.marker.evaluate({**entorno, "extra": ""}):
                pendientes.append(req.name)
    return vistos


if __name__ == "__main__":
    for _, (nombre, version, minimo) in sorted(cierre(sys.argv[1:]).items()):
        print(f"{nombre}=={version}    # Python {minimo}")

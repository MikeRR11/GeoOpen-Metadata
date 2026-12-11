"""Arma el ZIP de descarga de GeoOpen-Metadata: solo lo necesario para usar la aplicación.

Uso:  python scripts/empaquetar.py [carpeta_de_salida]      (por defecto, dist/)

El ZIP trae una carpeta «GeoOpen-Metadata-v{versión}» con `iniciar.bat`, el código, los esquemas XSD, los datos
incluidos y un LEEME.txt con los pasos de instalación. No incluye las pruebas, los metadatos de referencia del ICDE,
el entorno `.venv` ni datos de ejemplo. Es reproducible: el mismo código da el mismo ZIP.
"""
from __future__ import annotations

import sys
import zipfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ))
from metadatos_orto import __version__  # noqa: E402

CARPETAS_EXCLUIDAS = {".venv", "__pycache__", ".pytest_cache", "tests", "referencia", "ejemplo", "dist", "scripts"}
ARCHIVOS_EXCLUIDOS = {"requirements-dev.txt", "pytest.ini", ".gitattributes", ".gitignore"}
SCRIPTS_INCLUIDOS = {"validar.py"}
FECHA_FIJA = (2026, 1, 1, 0, 0, 0)

LEEME = """GeoOpen-Metadata {version}
Metadatos ISO 19139 de ortoimagen, MDT, MDS y base de datos vectorial, con su PDF. Gratis, local y sin ArcGIS.

PARA USARLA (Windows 10 u 11, 64 bits)
1. Descomprima esta carpeta donde quiera, por ejemplo D:\\Aplicaciones\\GeoOpen-Metadata.
   Evite abrir el programa desde dentro del ZIP: primero extraiga todo.
2. Haga doble clic en  iniciar.bat
   - La primera vez prepara el entorno y descarga unas dependencias (unos 100 MB; de 1 a 5 minutos; requiere internet).
   - Si le falta Python, el programa lo dice: instale Python 3.14 (64 bits) desde https://www.python.org/downloads/windows/
     marcando "Add python.exe to PATH".
3. Se abre el navegador en http://127.0.0.1:8765/ con la aplicacion. Todo se ejecuta en su equipo: no se sube nada a internet.
4. Para cerrar la aplicacion, cierre la ventana negra.

Guia paso a paso, con imagenes: https://github.com/MikeRR11/GeoOpen-Metadata/blob/main/aplicacion-web/docs/instructivo.md
Documentacion y codigo:        https://github.com/MikeRR11/GeoOpen-Metadata
Licencia MIT: vea el archivo LICENSE.
"""


def _incluir(ruta: Path) -> bool:
    relativa = ruta.relative_to(RAIZ)
    partes = relativa.parts
    if any(p in CARPETAS_EXCLUIDAS for p in partes[:-1]) and not (partes[0] == "scripts" and ruta.name in SCRIPTS_INCLUIDOS):
        return False
    if len(partes) == 1 and ruta.name in ARCHIVOS_EXCLUIDOS:
        return False
    return ruta.suffix != ".pyc"


def archivos() -> list[Path]:
    return sorted(p for p in RAIZ.rglob("*") if p.is_file() and _incluir(p))


def empaquetar(destino: Path) -> Path:
    destino.mkdir(parents=True, exist_ok=True)
    nombre = f"GeoOpen-Metadata-v{__version__}"
    zip_ruta = destino / f"{nombre}.zip"
    with zipfile.ZipFile(zip_ruta, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        def escribir(arcname: str, datos: bytes) -> None:
            info = zipfile.ZipInfo(f"{nombre}/{arcname}", FECHA_FIJA)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            z.writestr(info, datos)

        licencia = RAIZ.parent / "LICENSE"
        if licencia.is_file():
            escribir("LICENSE", licencia.read_bytes().replace(b"\r\n", b"\n"))
        escribir("LEEME.txt", LEEME.format(version=__version__).replace("\n", "\r\n").encode("utf-8"))
        for ruta in archivos():
            datos = ruta.read_bytes()
            if ruta.suffix == ".bat":  # el .bat de Windows debe llevar saltos CRLF aunque se arme desde Linux
                datos = datos.replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")
            escribir(ruta.relative_to(RAIZ).as_posix(), datos)
    return zip_ruta


if __name__ == "__main__":
    salida = empaquetar(Path(sys.argv[1]) if len(sys.argv) > 1 else RAIZ / "dist")
    print(f"{salida} ({salida.stat().st_size / 1e6:.1f} MB)")

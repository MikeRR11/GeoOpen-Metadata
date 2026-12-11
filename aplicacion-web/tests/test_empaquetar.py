"""El ZIP de descarga trae lo necesario para usar la aplicación y nada más."""
from __future__ import annotations

import importlib.util
import zipfile
from pathlib import Path

import metadatos_orto

RAIZ = Path(__file__).resolve().parent.parent
ESPECIFICACION = importlib.util.spec_from_file_location("empaquetar", RAIZ / "scripts" / "empaquetar.py")
empaquetar = importlib.util.module_from_spec(ESPECIFICACION)
ESPECIFICACION.loader.exec_module(empaquetar)


def test_zip_de_descarga(tmp_path):
    ruta = empaquetar.empaquetar(tmp_path)
    carpeta = f"GeoOpen-Metadata-v{metadatos_orto.__version__}"
    assert ruta.name == f"{carpeta}.zip"
    with zipfile.ZipFile(ruta) as z:
        assert z.testzip() is None
        nombres = set(z.namelist())
        necesarios = {"LICENSE", "LEEME.txt", "iniciar.bat", "requirements.txt", "README.md", "metadatos_orto/__main__.py",
                      "metadatos_orto/web/index.html", "metadatos_orto/datos/divipola.json", "scripts/validar.py"}
        assert {f"{carpeta}/{n}" for n in necesarios} <= nombres
        assert any(n.startswith(f"{carpeta}/metadatos_orto/esquemas/") for n in nombres)
        sobrantes = [n for n in nombres if any(p in n.split("/") for p in
                     (".venv", "__pycache__", "tests", "referencia", "ejemplo", "dist")) or n.endswith((".pyc", "pytest.ini"))]
        assert sobrantes == []
        bat = z.read(f"{carpeta}/iniciar.bat")
        assert b"\r\n" in bat and b"\n" not in bat.replace(b"\r\n", b"")
        assert "iniciar.bat".encode() in z.read(f"{carpeta}/LEEME.txt")


def test_zip_reproducible(tmp_path):
    uno = empaquetar.empaquetar(tmp_path / "a").read_bytes()
    dos = empaquetar.empaquetar(tmp_path / "b").read_bytes()
    assert uno == dos

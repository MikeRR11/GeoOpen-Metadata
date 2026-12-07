from __future__ import annotations

from conftest import crear_limite
from metadatos_orto import modulo_pdf
from metadatos_orto.productos import mdt
from test_mdt import crear_mdt


def test_carpeta_de_xml(tmp_path, datos):  # noqa: F811
    datos.update(raster=str(crear_mdt(tmp_path / "m.tif")), limite=str(crear_limite(tmp_path / "l.geojson")), pdf=False)
    r = mdt.generar(mdt.Solicitud(**datos))
    (r.ruta_xml.parent / "roto.xml").write_text("<a>", encoding="utf-8")
    res = {x["ruta_xml"]: x for x in modulo_pdf.pdf_en_lote(r.ruta_xml.parent)}
    assert res[str(r.ruta_xml)]["error"] is None and r.ruta_xml.with_suffix(".pdf").is_file()
    assert "mal formado" in res[str(r.ruta_xml.parent / "roto.xml")]["error"]
    assert modulo_pdf.main([str(r.ruta_xml)]) == 0 and modulo_pdf.main([str(tmp_path / "no.xml")]) == 2

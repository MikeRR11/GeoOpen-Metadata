# GeoOpen-Metadata

**Metadatos ISO 19139 de ortoimagen, MDT, MDS y bases de datos vectoriales, con su PDF. Gratis, en su equipo y sin ArcGIS.**

[![Pruebas](https://github.com/MikeRR11/GeoOpen-Metadata/actions/workflows/pruebas.yml/badge.svg)](https://github.com/MikeRR11/GeoOpen-Metadata/actions/workflows/pruebas.yml)
[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-green.svg)](LICENSE)
[![Última versión](https://img.shields.io/github/v/release/MikeRR11/GeoOpen-Metadata?label=descarga)](https://github.com/MikeRR11/GeoOpen-Metadata/releases/latest)

[**⬇ Descargar la última versión**](https://github.com/MikeRR11/GeoOpen-Metadata/releases/latest) ·
[Guía paso a paso](aplicacion-web/docs/instructivo.md) ·
[Manual completo](aplicacion-web/README.md) ·
[English summary](#english-summary)

> **Base y alcance:** el formato es el estándar internacional **ISO 19115 / ISO 19139**; el contenido (textos,
> ubicaciones, sistemas de referencia y declaraciones de calidad) sigue los metadatos de referencia de la
> **ICDE de Colombia** y la normativa del IGAC. Vea [Normas y alcance](#normas-y-alcance).

![Resultado: metadato válido y editor con el diseño del PDF](aplicacion-web/docs/img/resultado-valido.png)

## Empezar en tres pasos

1. **Descargue** el ZIP de la [última versión](https://github.com/MikeRR11/GeoOpen-Metadata/releases/latest)
   y extráigalo (clic derecho → *Extraer todo…*).
2. **Doble clic en `iniciar.bat`.** La primera vez instala lo necesario (de 1 a 5 minutos, con internet);
   si le falta Python, la propia aplicación le dice cuál instalar.
3. **Se abre el navegador** con la aplicación: indique su ortoimagen y su polígono límite, siga los 8 pasos y
   pulse *Generar y validar metadato*.

Requiere Windows 10 u 11 de 64 bits. No pide permisos de administrador. La guía con imágenes de cada paso está en
[aplicacion-web/docs/instructivo.md](aplicacion-web/docs/instructivo.md).

## Qué hace

| Producto | Insumo | Resultado |
|---|---|---|
| Ortoimagen | GeoTIFF | Metadato XML ISO 19139 + PDF + miniatura |
| Modelo digital de terreno (MDT) | GeoTIFF de elevación | Metadato XML ISO 19139 + PDF + miniatura |
| Modelo digital de superficie (MDS) | GeoTIFF de elevación | Metadato XML ISO 19139 + PDF + miniatura |
| Base de datos vectorial | `.gdb` o GeoPackage | Metadato XML ISO 19139 + PDF + miniatura |

- **Proponer los textos:** nombre, título, resumen, propósito y linaje se redactan a partir del archivo, el
  límite y el sensor; usted los corrige.
- **Validar de verdad:** esquemas XSD oficiales de ISO 19139, listas de códigos y reglas condicionales de ISO 19115.
- **Editar como en el PDF:** el metadato se abre con las secciones y rótulos del PDF para corregirlo campo a campo,
  guardar y volver a sacar solo el PDF.
- **Ubicación municipal o de proyecto:** la ubicación se toma del límite con la división del IGAC, o se describe un sitio
  puntual (un portal, un tramo de vía), incluso en un sistema de referencia local sin código EPSG.
- **Abrir cualquier XML ISO 19139,** por ejemplo los del ICDE, para validarlo, editarlo y sacar su PDF.

## Normas y alcance

La aplicación separa dos cosas: la **norma**, que es internacional, y el **contenido**, que es colombiano.

**Norma (internacional).** Cada metadato se escribe según el modelo de contenido de **ISO 19115** y se codifica en
XML según **ISO 19139:2007**, con geometrías en GML 3.2.1. Antes de entregarlo se valida contra los esquemas XSD
oficiales, las listas de códigos de ISO y las reglas condicionales de ISO 19115. Por eso cualquier catálogo
compatible con ISO 19139 (por ejemplo GeoNetwork) puede leer el resultado, sin importar el país.

**Contenido (perfil colombiano).** Lo que la aplicación propone para llenar el metadato se tomó de la práctica de
Colombia:

- **Referencia de «metadato completo»:** los registros publicados en el
  [catálogo de la ICDE](https://metadatos.icde.gov.co/geonetwork) (Infraestructura Colombiana de Datos
  Espaciales). La comparación campo a campo está en
  [aplicacion-web/docs/comparacion_icde.md](aplicacion-web/docs/comparacion_icde.md).
- **Ubicación:** departamentos, municipios y centros poblados de la división político-administrativa del IGAC.
- **Sistema de referencia:** MAGNA-SIRGAS 2018 / Origen Nacional (EPSG:9377) como caso esperado, y la
  Resolución IGAC 471 de 2020 en las declaraciones de calidad.
- **Textos y nombres:** redacción en español (idioma del metadato `spa`) y nombres de producto al estilo del IGAC,
  como `Orto10_…`, `MDT1_…` o `Carto2000_…`.

**Fuera de Colombia,** el XML que genera sigue siendo ISO 19139 válido. Sin embargo, los textos propuestos, las
listas de ubicación y las declaraciones de calidad corresponden a la norma colombiana: revíselos y reemplácelos por
los de su país o institución antes de publicar. La interfaz está solo en español.

## Su información no sale de su equipo

El servidor solo escucha en `127.0.0.1`. La aplicación lee sus archivos por su ruta, sin copiarlos ni subirlos. Fuera
de la instalación inicial, su única conexión es bajar de vez en cuando la división político-administrativa del IGAC,
sin enviar ningún dato suyo.

## Qué hay en este repositorio

La aplicación está en la carpeta [`aplicacion-web`](aplicacion-web). Se probó en un caso práctico real de
ortoimagen, MDT y base de datos vectorial.

Si trabaja con ArcGIS Pro, el toolbox anterior del mismo autor (`Generacion Metadatos.pyt`, metadato de ortoimagen y
MDT) está en su propio repositorio: [Toolbox-Metadatos-ISO19139](https://github.com/MikeRR11/Toolbox-Metadatos-ISO19139).

## Licencia

GeoOpen-Metadata es software libre bajo la [licencia MIT](LICENSE): puede usarlo, copiarlo, modificarlo y
distribuirlo, también en trabajos comerciales, conservando el aviso de derechos de autor. Se ofrece «tal cual», sin
garantía. Los esquemas XSD de ISO y los metadatos de referencia del catálogo de la ICDE que acompañan al código
conservan las condiciones de sus propios autores.

## ¿Algo no funciona o falta?

[Abra un reporte](https://github.com/MikeRR11/GeoOpen-Metadata/issues/new) con el texto de la ventana negra y, si
puede, el paso en que ocurrió. No adjunte sus ortoimágenes ni datos que no quiera publicar.

Para quienes desarrollan: las pruebas se corren con `python -m pytest` dentro de `aplicacion-web` (ver el
[manual](aplicacion-web/README.md#pruebas-automáticas)), y el ZIP de descarga se arma con
`python scripts/empaquetar.py`.

## English summary

**GeoOpen-Metadata** is a free, open-source (MIT) desktop tool for Windows. It generates **ISO 19115 metadata
encoded as ISO 19139 XML**, plus a PDF report, for orthoimagery, digital terrain models (DTM), digital surface
models (DSM) and vector databases (File Geodatabase or GeoPackage). ArcGIS is not required. It runs locally:
the server listens only on `127.0.0.1` and your files are never uploaded.

- **Standard (international):** every record is validated against the official ISO 19139:2007 XSD schemas
  (GML 3.2.1), the ISO code lists and the ISO 19115 conditional rules, so any ISO 19139-compliant catalogue,
  such as GeoNetwork, can read it.
- **Content (Colombian profile):** the proposed texts, locations, reference systems and quality statements follow
  the reference records of the Colombian Spatial Data Infrastructure ([ICDE](https://metadatos.icde.gov.co/geonetwork))
  and IGAC regulations: the IGAC administrative divisions, MAGNA-SIRGAS 2018 (EPSG:9377), IGAC Resolution 471
  of 2020, Spanish-language records (`spa`) and IGAC product naming.
- **Outside Colombia:** the output is still valid ISO 19139, but the proposed wording, location lists and quality
  statements are Colombian, so review and replace them with your own before publishing. The user interface is in
  Spanish only.
- **Any ISO 19139 record** can be opened in the tool to validate it, edit it and produce its PDF.

Download the latest release from the [Releases page](https://github.com/MikeRR11/GeoOpen-Metadata/releases/latest).
It requires Windows 10 or 11 (64-bit) and Python 3.12–3.15; `iniciar.bat` sets up everything else. Bug reports
are welcome in [Issues](https://github.com/MikeRR11/GeoOpen-Metadata/issues), in Spanish or English.

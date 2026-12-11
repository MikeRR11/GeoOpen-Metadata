# GeoOpen-Metadata

**Metadatos ISO 19139 de ortoimagen, MDT, MDS y bases de datos vectoriales, con su PDF. Gratis, en su equipo y sin ArcGIS.**

[![Pruebas](https://github.com/MikeRR11/GeoOpen-Metadata/actions/workflows/pruebas.yml/badge.svg)](https://github.com/MikeRR11/GeoOpen-Metadata/actions/workflows/pruebas.yml)
[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-green.svg)](LICENSE)
[![Última versión](https://img.shields.io/github/v/release/MikeRR11/GeoOpen-Metadata?label=descarga)](https://github.com/MikeRR11/GeoOpen-Metadata/releases/latest)

[**⬇ Descargar la última versión**](https://github.com/MikeRR11/GeoOpen-Metadata/releases/latest) ·
[Guía paso a paso](aplicacion-web/docs/instructivo.md) ·
[Manual completo](aplicacion-web/README.md)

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

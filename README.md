# Generación de metadatos ISO 19139

Herramientas para generar metadatos **ISO 19139 / ISO 19115** de productos cartográficos. El repositorio tiene
dos desarrollos, cada uno en su rama:

| Rama | Contenido | Requiere ArcGIS |
|---|---|---|
| [`main`](https://github.com/MikeRR11/Toolbox-Metadatos-ISO19139/tree/main) (esta) | Aplicación web local: metadato XML y PDF de ortoimagen, MDT, MDS y base de datos vectorial (GDB o GeoPackage) | No |
| [`toolbox-arcgis-pro`](https://github.com/MikeRR11/Toolbox-Metadatos-ISO19139/tree/toolbox-arcgis-pro) | Toolbox de ArcGIS Pro (`Generacion Metadatos.pyt`): metadato de ortoimagen y MDT | Sí |

## Aplicación web

Está en la carpeta [`aplicacion-web`](aplicacion-web). Corre en el equipo del usuario con Python puro, sin
ArcGIS ni `arcpy`; el servidor solo escucha en `127.0.0.1` y no sube nada a internet.

Para usarla:

1. Descargue el repositorio (**Code → Download ZIP**) y descomprímalo.
2. Entre a la carpeta `aplicacion-web` y haga doble clic en `iniciar.bat`.

Los requisitos, la instalación paso a paso y el uso están en [aplicacion-web/README.md](aplicacion-web/README.md).

## Toolbox de ArcGIS Pro

El toolbox original se conserva sin cambios en la rama
[`toolbox-arcgis-pro`](https://github.com/MikeRR11/Toolbox-Metadatos-ISO19139/tree/toolbox-arcgis-pro), junto con
su documentación y créditos. La aplicación web parte de ese toolbox.

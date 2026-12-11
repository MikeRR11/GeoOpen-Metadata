# Guía paso a paso de GeoOpen-Metadata

Para generar el metadato ISO 19139 y su PDF de una ortoimagen, un modelo digital de terreno (MDT), un modelo
digital de superficie (MDS) o una base de datos vectorial, sin ArcGIS y sin subir nada a internet.

**Contenido:** [1. Antes de empezar](#1-antes-de-empezar) · [2. Descargar e instalar](#2-descargar-e-instalar) ·
[3. Generar un metadato](#3-generar-un-metadato) · [4. Revisar y corregir](#4-revisar-y-corregir) ·
[5. Solo el PDF o un XML que ya tiene](#5-solo-el-pdf-o-un-xml-que-ya-tiene) · [6. Si algo falla](#6-si-algo-falla) ·
[7. Actualizar y desinstalar](#7-actualizar-y-desinstalar)

## 1. Antes de empezar

| Necesita | Detalle |
|---|---|
| Un equipo con Windows 10 u 11 de 64 bits | No pide permisos de administrador. |
| Internet, solo la primera vez | Para bajar unas dependencias (unos 100 MB). Después funciona sin conexión. |
| 350 MB libres en disco | Para el entorno que la aplicación crea sola. |
| Sus archivos | El GeoTIFF del producto (o la `.gdb` / `.gpkg`) y un polígono límite (`.shp`, `.gpkg`, `.geojson`, `.kml` o una capa de una `.gdb`). |

La aplicación lee sus archivos desde donde estén, sin copiarlos ni subirlos, y escribe el metadato en la carpeta
de salida que usted indique.

## 2. Descargar e instalar

**1. Descargue el ZIP.** Entre a la [página de versiones](https://github.com/MikeRR11/GeoOpen-Metadata/releases/latest)
y descargue `GeoOpen-Metadata-vX.Y.Z.zip` (unos 6 MB).

**2. Extraiga todo.** Clic derecho sobre el ZIP → **Extraer todo…** y elija una carpeta, por ejemplo
`D:\Aplicaciones\GeoOpen-Metadata`. No lo ejecute desde dentro del ZIP.

**3. Instale Python, solo si no lo tiene.** Abra PowerShell y ejecute:

```powershell
py --list
```

Si no aparece la versión 3.12, 3.13, 3.14 o 3.15 (o el comando no existe), descargue **Python 3.14 (Windows
installer, 64-bit)** desde <https://www.python.org/downloads/windows/>, ábralo, marque **«Add python.exe to PATH»**
y pulse **Install Now**. El Python 2.7 de ArcGIS no sirve, pero puede quedarse instalado.

**4. Haga doble clic en `iniciar.bat`.** La primera vez prepara el entorno y baja las dependencias (de 1 a 5
minutos). Cuando termina, se abre el navegador en <http://127.0.0.1:8765/> con la aplicación. Las veces siguientes
arranca en unos segundos y sin internet.

> **Para cerrar la aplicación,** cierre la ventana negra. Cerrar la pestaña del navegador no la detiene.

Si Windows muestra «Windows protegió su PC», pulse **Más información → Ejecutar de todas formas**: el archivo
`iniciar.bat` es texto y puede abrirlo con el Bloc de notas para ver qué hace.

## 3. Generar un metadato

Arriba se elige el producto: **Ortoimagen**, **Modelo digital de terreno**, **Modelo digital de superficie** o
**Base de datos vectorial**. El formulario es un asistente de 8 pasos; la columna izquierda muestra en cuáles
faltan datos obligatorios. Puede saltar de un paso a otro sin perder lo escrito.

### Paso 1. Archivos

![Paso 1: archivos y análisis](img/paso1-archivos.png)

1. Escriba o pegue la ruta del GeoTIFF, la del polígono límite y la de la carpeta de salida. **Examinar…** abre
   el selector de archivos de Windows (para una `.gdb` como límite, entre en ella y abra cualquier archivo).
2. Pulse **Analizar archivos**. La aplicación lee la cabecera y muestra el GSD, las dimensiones, las bandas, el
   sistema de referencia, las esquinas, la compresión y el área del límite. Si algo no cuadra (por ejemplo, un
   sistema distinto de MAGNA-SIRGAS / Origen-Nacional), lo avisa aquí.

### Paso 2. Producto

![Paso 2: producto y ubicación](img/paso2-producto.png)

1. **Ubicación.** Pulse **Ubicar desde el límite** para que la aplicación tome el departamento, el municipio y el
   centro poblado a partir del polígono (con la copia local de la división político-administrativa del IGAC).
   También puede elegirlos a mano. Si el producto es de un sitio puntual (un portal de túnel, un tramo de
   vía), cambie **Tipo de ubicación** a *Proyecto* y escriba el nombre del sitio.
2. Escriba la **fecha del vuelo** y el **sensor**.
3. Pulse **Proponer nombre, título y textos**. La aplicación redacta el nombre del archivo, el título, el
   resumen y la declaración de linaje; puede editarlos. Si los deja vacíos, se redactan solos al generar.

### Pasos 3 a 5. Organización, licencia y calidad

- **Organización:** los datos de contacto de quien produce el metadato (obligatorio el nombre). Pulse **Guardar datos
  de mi organización** al final para no volver a escribirlos: quedan en su equipo, en `%USERPROFILE%\.metadatos-orto`.
- **Licencia y restricciones:** elija una plantilla (derechos reservados, uso exclusivo del contratante,
  Creative Commons) o escriba su propio texto.
- **Calidad y linaje:** viene redactada; agregue informes de calidad si los tiene.

### Pasos 6 y 7. Fechas, distribución y procesamiento (opcionales)

Fechas de creación y revisión, formato y enlace de descarga, miniatura, y los datos del procesamiento
(remuestreo, calibración, software). Aquí también se activa **Generar también el metadato en PDF**.

### Paso 8. Revisar y generar

![Paso 8: revisar y generar](img/paso8-revisar.png)

El resumen muestra los datos principales y lista lo obligatorio que falte, con un enlace al paso que lo
contiene. Cuando todo está completo, pulse **Generar y validar metadato**. Se escriben en la carpeta de salida el
XML (`Orto10_Metadato_15806_20250225.xml`, por ejemplo), el PDF y, si la pidió, la miniatura.

## 4. Revisar y corregir

![Resultado válido](img/resultado-valido.png)

La aplicación valida el XML contra los esquemas oficiales de ISO 19139, las listas de códigos y las reglas
condicionales de ISO 19115, y muestra **Válido** o la lista de errores y advertencias.

El metadato generado se abre en el editor **Documento (como el PDF)**, con las mismas secciones y rótulos del PDF:

![Editor del documento](img/editor-documento.png)

- Haga clic en cualquier valor para corregirlo. Lo cambiado se resalta.
- Lo marcado **solo lectura** se calcula del ráster al generar el PDF.
- **Validar** comprueba sin guardar; **Guardar cambios** sobrescribe el XML (solo si está bien formado);
  **Descartar cambios** vuelve a lo guardado.
- La vista **XML** muestra el texto completo, para agregar o quitar elementos.

## 5. Solo el PDF o un XML que ya tiene

- **Solo el PDF:** en el editor, **Generar solo el PDF** lo rehace a partir del XML guardado, sin regenerar el
  metadato; **Ver PDF** lo abre.
- **Un XML de otro día o de otro programa:** en la pestaña **Abrir XML y PDF** (arriba a la derecha) cárguelo
  para validarlo, editarlo y sacar su PDF. La ortoimagen es opcional; si la indica, el PDF incluye sus propiedades.

## 6. Si algo falla

| Situación | Qué hacer |
|---|---|
| `iniciar.bat` dice que no encuentra Python | Instale Python 3.14 de 64 bits como en el paso 2.3 y vuelva a ejecutarlo. |
| «No hay conexión con pypi.org» | Revise internet. Con proxy, en PowerShell, dentro de la carpeta: `$env:HTTPS_PROXY = "http://usuario:clave@proxy:puerto"; .\iniciar.bat` |
| La instalación se cortó | Vuelva a ejecutar `iniciar.bat`: retoma donde quedó. El detalle está en `.venv\instalacion.log`. |
| El puerto 8765 está ocupado | La aplicación usa el siguiente libre y lo muestra en la ventana. Para fijar uno: `.\iniciar.bat --puerto 9000`. |
| «No existe el archivo» al analizar | Revise la ruta; puede pegarla con el botón derecho. Si la carpeta cambió de lugar, vuelva a elegirla con **Examinar…**. |
| Nada de lo anterior | Borre la carpeta `.venv` y ejecute `iniciar.bat` de nuevo: reinstala desde cero. Si persiste, [abra un reporte](https://github.com/MikeRR11/GeoOpen-Metadata/issues/new) con el texto de la ventana negra. |

## 7. Actualizar y desinstalar

- **Actualizar:** descargue la versión nueva, extráigala en otra carpeta (o sobre la anterior) y ejecute
  `iniciar.bat`; instala solo lo que cambió. Sus datos de organización no se pierden.
- **Desinstalar:** borre la carpeta de la aplicación y, si quiere quitar también lo guardado,
  `%USERPROFILE%\.metadatos-orto`.

## Privacidad

El servidor solo escucha en `127.0.0.1` (su propio equipo). Sus archivos no se copian ni se suben. La única
conexión que hace la aplicación, además de la instalación inicial, es bajar de vez en cuando la copia de la
división político-administrativa del IGAC; no envía ningún dato suyo.

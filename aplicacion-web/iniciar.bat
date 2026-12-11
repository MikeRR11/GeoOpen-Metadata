@echo off
rem Arranca la aplicacion local de metadatos ISO 19139.
rem La primera vez crea el entorno .venv con Python 3.12 a 3.15 e instala las dependencias (requiere internet).
rem En cada arranque comprueba el entorno: si quedo incompleto, si cambio requirements.txt o si su Python
rem no es compatible, lo repara solo. Cualquier error deja la ventana abierta con el motivo.
setlocal EnableExtensions
title GeoOpen-Metadata
cd /d "%~dp0"
set "VENV=%~dp0.venv"
set "PYV=%VENV%\Scripts\python.exe"
set "MARCA=%VENV%\requisitos-instalados.txt"
set "REGISTRO=%VENV%\instalacion.log"

if not exist "%PYV%" goto :crear
call :version_compatible "%PYV%" || goto :recrear
if not exist "%MARCA%" goto :instalar
fc /b "%MARCA%" requirements.txt >nul 2>&1 || goto :instalar
"%PYV%" -c "import metadatos_orto.servidor" >nul 2>&1 || goto :instalar
goto :arrancar

:recrear
echo El entorno .venv usa una version de Python no compatible; se vuelve a crear.
rmdir /s /q "%VENV%" 2>nul
if exist "%VENV%" (
    echo No se pudo borrar la carpeta .venv. Cierre otras ventanas de la aplicacion e intente de nuevo.
    goto :error
)

:crear
call :buscar_python
if not defined PYBASE goto :sin_python
echo Preparando el entorno por primera vez con Python %PYVER%. Esto tarda unos minutos...
"%PYBASE%" -m venv "%VENV%"
if errorlevel 1 (
    echo No se pudo crear el entorno .venv con "%PYBASE%".
    rmdir /s /q "%VENV%" 2>nul
    goto :error
)

:instalar
echo Instalando las dependencias (necesita internet; puede tardar varios minutos)...
del "%MARCA%" 2>nul
"%PYV%" -m pip install --disable-pip-version-check --no-input --log "%REGISTRO%" -r requirements.txt
if errorlevel 1 goto :fallo_instalacion
"%PYV%" -c "import metadatos_orto.servidor"
if errorlevel 1 (
    echo.
    echo Las dependencias se instalaron pero la aplicacion no carga. Detalle en:
    echo   %REGISTRO%
    goto :error
)
copy /y requirements.txt "%MARCA%" >nul
echo Entorno listo.

:arrancar
"%PYV%" -m metadatos_orto %*
if errorlevel 1 (
    echo.
    echo La aplicacion se detuvo con un error; el detalle esta arriba.
    goto :error
)
exit /b 0

rem ---------------------------------------------------------------- subrutinas
:buscar_python
rem Prefiere 3.14 (la mas probada); luego 3.13, 3.12 y 3.15. Si no hay lanzador "py", usa "python" del PATH.
set "PYBASE="
set "PYVER="
for %%v in (3.14 3.13 3.12 3.15) do if not defined PYBASE call :probar py -%%v
if not defined PYBASE call :probar python
exit /b 0

:probar
set "CANDIDATO="
for /f "usebackq delims=" %%p in (`%* -c "import sys; print(sys.executable)" 2^>nul`) do set "CANDIDATO=%%p"
if not defined CANDIDATO exit /b 1
call :version_compatible "%CANDIDATO%" || exit /b 1
set "PYBASE=%CANDIDATO%"
for /f "usebackq delims=" %%p in (`call "%CANDIDATO%" -c "import platform; print(platform.python_version())"`) do set "PYVER=%%p"
exit /b 0

:version_compatible
"%~1" -c "import sys; sys.exit(0 if (3, 12) <= sys.version_info[:2] <= (3, 15) and sys.maxsize > 2**32 else 1)" >nul 2>&1
exit /b %errorlevel%

:sin_python
echo.
echo No se encontro Python 3.12, 3.13, 3.14 o 3.15 de 64 bits en este equipo.
echo Instalelo desde https://www.python.org/downloads/windows/ (recomendado: Python 3.14,
echo "Windows installer (64-bit)") y marque "Add python.exe to PATH" durante la instalacion.
echo Las versiones mas antiguas (como el Python 2.7 de ArcGIS) no sirven y pueden quedarse instaladas.
goto :error

:fallo_instalacion
echo.
"%PYV%" -c "import urllib.request as u; u.urlopen('https://pypi.org/simple/pip/', timeout=15)" >nul 2>&1
if errorlevel 1 (
    echo No se pudieron descargar las dependencias: no hay conexion con https://pypi.org.
    echo Revise la conexion a internet. Si la red usa proxy, configurelo antes de ejecutar este archivo, por ejemplo:
    echo   set HTTPS_PROXY=http://usuario:clave@proxy.empresa.com:8080
) else (
    echo No se pudieron instalar las dependencias. Detalle en:
    echo   %REGISTRO%
)
echo Al volver a ejecutar iniciar.bat se retoma la instalacion.
goto :error

:error
echo.
pause
exit /b 1

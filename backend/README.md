# Consola Pacifics

Esta carpeta contiene la consola autenticada de Pacifics y su API en Python. El escenario de Andina Pay sirve para recorrer una investigación con datos ficticios, desde el resumen de riesgos hasta la evidencia de un hallazgo y las relaciones de su activo en el grafo.

El sitio público y su demo viven en [`frontend/`](../frontend/). El backend se ejecuta en local con FastAPI, Uvicorn y SQLite.

## Levantar la consola

Estos comandos se ejecutan desde la raíz del repositorio en PowerShell. La versión se probó con Python 3.15.

```powershell
Set-Location backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe sever.py migrate
.\.venv\Scripts\python.exe sever.py create-user operador@demo.example --org andina-demo --role admin
.\.venv\Scripts\python.exe sever.py
```

El comando `create-user` te pide elegir y confirmar una contraseña. Úsalo solo en el primer arranque o para crear otra cuenta. Si el puerto 8000 ya está ocupado, inicia el servidor con `sever.py --port 8001` y abre la consola en ese puerto.

Abre [Pacifics](http://127.0.0.1:8000/) e inicia sesión. Aparecerá **Resumen cloud**. Para probar el recorrido, entra a **Prioridad crítica**, inspecciona un hallazgo y pulsa **Ver activo en el grafo**. Al volver a Hallazgos se conservan el filtro y la selección.

| Rol | Qué puede hacer |
| --- | --- |
| `viewer` | Consultar el inventario, los hallazgos y el estado de su organización. |
| `analyst` | Consultar, cargar muestras y verificar una acción aprobada del escenario. |
| `admin` | Revisar y aprobar propuestas, además de las acciones del analista. |

## Dónde está cada cosa

| Ruta | Contenido |
| --- | --- |
| [`sever.py`](sever.py) | Arranque del servidor y comandos para preparar la base o crear cuentas. |
| [`api_pacifics/http/`](api_pacifics/http/) | Rutas de FastAPI, validación de peticiones y control de sesión. |
| [`api_pacifics/dominio/`](api_pacifics/dominio/) y [`api_pacifics/servicios/`](api_pacifics/servicios/) | Reglas del escenario y permisos para aplicar cada acción. |
| [`api_pacifics/persistencia/`](api_pacifics/persistencia/) y [`migraciones/`](migraciones/) | Conexión, repositorios y esquema de SQLite. Los cambios del escenario guardan su auditoría en la misma transacción. |
| [`presentacion/`](presentacion/) | Plantillas HTML, estilos, scripts de la consola y animaciones. |
| [`datos/`](datos/) y [`tests/`](tests/) | Inventario ficticio y pruebas automatizadas. |

La API documentada se puede consultar en [Swagger](http://127.0.0.1:8000/docs). El inventario del escenario está disponible en `GET /api/v1/scenario/assets` con una sesión activa.

## Datos locales y pruebas

SQLite se guarda en `.pacifics-data/demo.sqlite3` dentro de esta carpeta. La base, las contraseñas de prueba, el entorno virtual y la configuración privada se quedan en cada equipo. Puedes volver a ejecutar `migrate` para actualizar el esquema conservando las cuentas y el estado.

Desde `backend/`, instala las dependencias de pruebas y ejecuta la suite:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

Las pruebas cubren el acceso, el aislamiento entre organizaciones, las decisiones concurrentes y la reversión de un cambio cuando falla su auditoría. **Fuentes de datos**, el grafo y la verificación usan el escenario simulado de Andina Pay.

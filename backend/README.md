# Pacifics · Demo pública de la consola

Dos rutas de Andina Pay llegan a la misma copia de transacciones. ¿Qué pasa si se retira la lectura al rol que comparten?

[![Centro de mando de Andina Pay con dos rutas que comparten un permiso de lectura](media/centro-de-mando.png)](media/centro-de-mando.png)

**[Ver el video de Pacifics · 36 segundos](https://raw.githubusercontent.com/rickyvels/prototipo_pacifics/main/backend/media/Pacifics-Lanzamiento.mp4)** · [Subtítulos en español](media/Pacifics-Lanzamiento.srt) · [Instalar la consola](#levantar-la-consola)

El video muestra la demo y funciones de Pacifics Core con datos ficticios. Esta versión pública incluye la consola de Andina Pay con FastAPI, Uvicorn y SQLite, y un ejercicio independiente de Bahía Sur. La [web pública](../frontend/) se ejecuta por separado.

## Recorrer Andina Pay

1. En **Centro de mando**, abre **Aplicación de pagos** o **Identidad directa** para consultar la fuente de cada relación.
2. Vuelve al centro y compara **Actual** con **Sin lectura**. La proyección pasa de dos rutas a cero. Los indicadores conservan el estado actual del escenario.
3. Abre **Ver grafo** para explorar las entidades o **Simular impacto** para evaluar el cambio. La vista previa no guarda decisiones ni modifica permisos externos.

## Probar una decisión de acceso en 30 segundos

El equipo de Pagos informa que retiró el permiso de lectura del servicio de cobros. El directorio todavía lo muestra vigente. ¿Qué evidencia falta para cerrar el caso?

Desde la raíz del repositorio, ejecuta el [ejemplo de Bahía Sur](ejemplos/contraste.py) con Python 3.10 o superior. Solo usa la biblioteca estándar y datos ficticios.

```powershell
python backend/ejemplos/contraste.py
python -m unittest backend.tests.test_contraste -v
```

| Caso | Pagos | Directorio | Resultado esperado |
| --- | --- | --- | --- |
| R01 | Retirado | Vigente | Pendiente por discrepancia |
| R02 | Retirado | Sin registro de lectura | Falta evidencia |
| R03 | Retirado | Retirado | Retirada confirmada en la muestra |

El ejemplo compara la cuenta, el recurso y la acción. En R02 hay evidencia sobre escritura, que no permite concluir si alguien aún puede leer. Para probar otra combinación, cambia el [CSV de Pagos](ejemplos/pagos.csv) o el [JSON del directorio](ejemplos/directorio.json) en una copia local.

### Alcance de esta versión

La consola de Andina Pay usa SQLite. El ejemplo de Bahía Sur se ejecuta por separado y solo lee los dos archivos de muestra. Pacifics Core se desarrolla en privado con PostgreSQL y Neo4j. Esta demo no modifica permisos externos ni acredita una corrección en producción.

## Levantar la consola

Estos comandos se ejecutan desde la raíz del repositorio en PowerShell. La versión se probó con Python 3.15.

```powershell
Set-Location backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe sever.py migrate
```

### Cuentas temporales para la demo local

Desde `backend/`, crea las cuentas que quieras usar:

```powershell
.\.venv\Scripts\python.exe sever.py create-user admin@andina.example --org andina-demo --role admin
.\.venv\Scripts\python.exe sever.py create-user analista-ae8b@andina.example --org andina-pruebas --role analyst
```

Elige una contraseña distinta para cada cuenta cuando la terminal la solicite. Las cuentas se guardan en el SQLite local. Si ya habías creado una, usa la contraseña que le asignaste.

```powershell
.\.venv\Scripts\python.exe sever.py
```

Si el puerto 8000 ya está ocupado, agrega `--port 8001` al comando y abre la consola en ese puerto.

Abre [Pacifics](http://127.0.0.1:8000/) e inicia sesión. Aparecerá **Centro de mando**, con las dos rutas del escenario hacia `transactions-backup` y el punto de corte que comparten. Para probar el recorrido, pulsa **Investigar ruta**, revisa la evidencia de cada relación y sigue a **Remediación y verificación**: el plan R-001 se aprueba en **Decisión**, se compara en **Simulación** y se comprueba en **Verificación**.

El menú agrupa las vistas en Operación, Investigación, Respuesta y Gobernanza. En **Seguridad cloud**, **Activos críticos** abre **Inventario de activos** con ese filtro aplicado. El selector de la barra superior cambia a **Core · Laboratorio**, que consulta `GET /api/v1/core/exposicion` y avisa que Core todavía no está configurado en esta consola.

**Eficiencia operativa** usa datos ilustrativos y lo indica en la vista. **API, MCP y CLI** llama de verdad a la API con tu sesión; las respuestas de la CLI y del servidor MCP se calculan en el navegador porque aún no están publicados.

| Rol | Qué puede hacer |
| --- | --- |
| `viewer` | Consultar el inventario, los hallazgos y el estado de su organización. |
| `analyst` | Consultar, cargar muestras y verificar una acción aprobada del escenario. |
| `admin` | Revisar y aprobar propuestas, además de las acciones del analista. |

## Actualizar una copia existente

Detén el servidor con `Ctrl+C`. Desde la raíz del repositorio, en la rama `main`, ejecuta:

```powershell
git pull --ff-only origin main
Set-Location backend
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe sever.py migrate
.\.venv\Scripts\python.exe sever.py
```

Si Git indica que `main` diverge o que hay cambios locales que se sobrescribirían, resuélvelos antes de continuar. `migrate` conserva las cuentas y el estado del escenario.

## Publicar la consola

La consola se publica como un contenedor con el [`Dockerfile`](Dockerfile) de esta carpeta. Necesita un servicio que ejecute contenedores y ofrezca un **disco permanente**, porque las cuentas, las sesiones y el estado del escenario viven en SQLite. Vercel solo publica el sitio estático de `frontend/` y no sirve para esta parte.

El contenedor prepara o actualiza la base con `migrate` en cada arranque, así que una nueva versión conserva las cuentas.

### Variables de entorno

| Variable | Valor | Para qué |
| --- | --- | --- |
| `PACIFICS_PUBLIC_ORIGIN` | `https://<servicio>.onrender.com` | Dirección con la que se abre la consola. Es obligatoria fuera de `localhost`: activa la cookie solo por HTTPS, la cabecera HSTS y oculta la documentación interactiva de la API. |
| `PACIFICS_PROXY_HOPS` | `1` | Proxies de confianza delante del contenedor. Permite limitar los intentos de inicio de sesión por visitante y no por la dirección del proxy. |
| `PACIFICS_DB` | `/var/data/pacifics.sqlite3` | Ruta de la base. Ya viene así en la imagen; el disco se monta en `/var/data`. |
| `PORT` | La asigna el servicio | Puerto en el que escucha el contenedor. |

### Pasos en Render

1. Crea el servicio en **New → Web Service** a partir de este repositorio, con **Language** `Docker`, **Branch** `main` y **Root Directory** `backend`.
2. Elige un plan de pago: los planes gratuitos se duermen y no admiten discos.
3. Añade las variables `PACIFICS_PUBLIC_ORIGIN` y `PACIFICS_PROXY_HOPS`.
4. Añade un disco con **Mount Path** `/var/data` (1 GB es suficiente).
5. En **Health Check Path** escribe `/api/health`.
6. Pon en `PACIFICS_PUBLIC_ORIGIN` la dirección que te da Render, `https://<servicio>.onrender.com`.

Pacifics todavía no tiene dominio propio. Cuando lo tenga, añádelo en **Custom Domains**, crea en su DNS el registro `CNAME` que indique Render y cambia `PACIFICS_PUBLIC_ORIGIN` por esa dirección.

### Cuentas en el servidor

Crea las cuentas desde la pestaña **Shell** del servicio. Cada comando pide la contraseña dos veces:

```sh
python sever.py create-user persona@cliente.com --org cliente --role analyst
```

Usa contraseñas nuevas, de al menos 12 caracteres. Cada organización ve su propio estado del escenario y su auditoría.

La consola publicada sigue mostrando el escenario ficticio de Andina Pay: todavía no importa datos reales de un cliente.

### Segundo factor y usuarios

Cada persona activa su segundo factor en **Configuración → Mi seguridad** con cualquier app de autenticación (códigos TOTP de 6 cifras). Al activarlo se cierran sus demás sesiones y recibe 10 códigos de recuperación de un solo uso. Con el segundo factor activo, el inicio de sesión pide el código en **Usar segundo factor o código de recuperación**. Tras 10 códigos incorrectos en 15 minutos al iniciar sesión, la cuenta espera antes de aceptar otro; un administrador levanta la espera al restablecer la contraseña o retirar el segundo factor de esa cuenta. Con la sesión ya abierta, 10 códigos o contraseñas incorrectos cierran esa sesión sin afectar a las demás.

Los administradores invitan personas desde **Configuración → Usuarios y accesos**. La consola no envía correos: muestra una contraseña temporal una sola vez y el administrador la comparte por un canal seguro. Quien entra con una contraseña temporal debe cambiarla antes de ver la consola. Desde la misma pantalla se cambia el rol, se desactiva una cuenta, se restablece su contraseña o se retira su segundo factor. Siempre queda al menos un administrador activo.

Si el único administrador pierde su teléfono y sus códigos de recuperación, retira el segundo factor desde la pestaña **Shell**:

```sh
python sever.py reset-2fa persona@cliente.com
```

Los inicios de sesión, los cambios de contraseña, el segundo factor y la gestión de usuarios quedan en **Auditoría**, en la categoría **Accesos y cuentas**. Los administradores ven los de toda la organización; el resto de roles, solo los suyos.

La clave de cada segundo factor se guarda en la base de SQLite sin cifrar, igual que el resto del estado. Protege el disco del servidor y sus copias de seguridad.

## Dónde está cada cosa

| Ruta | Contenido |
| --- | --- |
| [`sever.py`](sever.py) | Arranque del servidor y comandos para preparar la base, crear cuentas o retirar un segundo factor. |
| [`api_pacifics/http/`](api_pacifics/http/) | Rutas de FastAPI, validación de peticiones y control de sesión. |
| [`api_pacifics/dominio/`](api_pacifics/dominio/) y [`api_pacifics/servicios/`](api_pacifics/servicios/) | Reglas del escenario y permisos para aplicar cada acción. |
| [`api_pacifics/persistencia/`](api_pacifics/persistencia/) y [`migraciones/`](migraciones/) | Conexión, repositorios y esquema de SQLite. Los cambios del escenario guardan su auditoría en la misma transacción. |
| [`presentacion/plantillas/`](presentacion/plantillas/) | HTML de inicio de sesión y de la consola. |
| [`presentacion/estaticos/`](presentacion/estaticos/) | Estilos en `css/`, comportamiento en `js/` e imágenes en `imagenes/`. Las animaciones se organizan dentro de `css/animaciones/` y `js/animaciones/`. |
| [`datos/`](datos/) y [`tests/`](tests/) | Inventario ficticio y pruebas automatizadas. |

La API documentada se puede consultar en local en [Swagger](http://127.0.0.1:8000/docs); en la consola publicada está oculta. El inventario del escenario está disponible en `GET /api/v1/scenario/assets` con una sesión activa.

## Datos locales y pruebas

SQLite se guarda en `.pacifics-data/demo.sqlite3` dentro de esta carpeta. La base, el entorno virtual y la configuración privada se quedan en cada equipo.

El inventario de `datos/inventario_demostracion.json` alimenta el escenario de Andina Pay. Git ignora la base local y las cachés de Python.

Desde `backend/`, instala las dependencias de pruebas y ejecuta la suite:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

Las pruebas cubren el acceso, el segundo factor y los códigos de recuperación, la contraseña temporal, la gestión de usuarios, los límites de intentos, las peticiones retenidas o simultáneas a un cambio de permisos, el aislamiento entre organizaciones, las decisiones concurrentes, la reversión de un cambio cuando falla su auditoría y la consola publicada detrás de un proxy con HTTPS. **Conectores**, el grafo y la verificación usan el escenario simulado de Andina Pay.

# Pacifics

**Intelligent Security. Efficient by Design.**

Sitio web y demo interactiva de Pacifics: una plataforma que conecta, correlaciona y analiza la información de seguridad que una organización ya tiene (vulnerabilidades, activos, identidades y cloud) para convertirla en contexto, rutas de ataque y prioridades explicables.

## Estructura

```
prototipo_pacifics/
├── frontend/   Sitio web y demo interactiva (HTML, CSS y JavaScript, sin paso de build)
├── backend/    Consola autenticada, API en Python y pruebas
└── README.md
```

## Frontend

Páginas principales:

| Archivo | Qué es |
| --- | --- |
| `frontend/index.html` | Sitio principal |
| `frontend/plataforma.html` | Demo interactiva de la consola, con datos ficticios de «Andina Pay» |
| `frontend/demo.html` | Reservar una demo |
| `frontend/brecha.html` | Respuesta ante una brecha |

### Verlo en local

Desde la raíz del repositorio:

```bash
python -m http.server 4321 --directory frontend
```

Y abre http://localhost:4321.

## Despliegue

El sitio se publica en Vercel. Los proyectos de Vercel usan `frontend` como «Root Directory», y `frontend/vercel.json` indica que se sirva esa carpeta tal cual, sin build.

- Cada pull request genera una vista previa.
- Lo que se fusiona en `main` se publica en producción, así que los cambios van siempre por una rama y un pull request.

## Backend

La consola V6 y su API usan FastAPI y SQLite. Se ejecutan en local o se publican como un contenedor de Docker con un disco permanente. La guía del backend explica cómo [instalar la consola](backend/README.md#levantar-la-consola), [crear cuentas de demo](backend/README.md#cuentas-temporales-para-la-demo-local), [actualizar una copia existente](backend/README.md#actualizar-una-copia-existente) y [publicarla](backend/README.md#publicar-la-consola).

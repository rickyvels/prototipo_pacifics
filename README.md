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
| `frontend/index.html` | Portada, en ocho secciones: presentación, problema, cómo funciona, consola, caso práctico, integraciones, confianza y programa piloto |
| `frontend/tecnologia.html` | Detalles técnicos: capacidades y su estado, fuentes, escenarios, casos de uso, seguridad de IA y preguntas |
| `frontend/roadmap.html` | Qué funciona hoy y las seis etapas del roadmap |
| `frontend/empresa.html` | Misión, visión, principios y Latinoamérica |
| `frontend/plataforma.html` | Demo interactiva de la consola, con datos ficticios de «Andina Pay» |
| `frontend/caso-php.html` | Caso guiado: un CVE real de PHP en seis servidores ficticios |
| `frontend/registro.html` | Registro con una encuesta de 2 minutos; guarda en Supabase |
| `frontend/privacidad.html` | Qué datos guarda la web y para qué |
| `frontend/assets/video/` | Video de la portada, en español e inglés |

Todas las páginas están en español e inglés. El español va escrito en el HTML y el inglés en `frontend/assets/js/en-*.js`: si cambias una frase en español, cambia también su clave en ese archivo.

### Registro en Supabase

La web solo puede añadir respuestas, nunca leerlas. La guía para [crear la tabla, conectarla y ver las respuestas](backend/supabase/README.md) está en el backend. En local la encuesta funciona, pero no envía nada.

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

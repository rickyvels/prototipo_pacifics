# Consola de Pacifics publicada en un contenedor.
# La base SQLite vive en /var/data: monta ahí un disco permanente o se perderán cuentas y estado.
FROM python:3.15-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PACIFICS_HOST=0.0.0.0 \
    PACIFICS_DB=/var/data/pacifics.sqlite3 \
    PORT=8000

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN mkdir -p /var/data

EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
    CMD python -c "import os, urllib.request; urllib.request.urlopen(f'http://127.0.0.1:{os.environ[\"PORT\"]}/api/health', timeout=4)"

# Prepara o actualiza el esquema (conserva cuentas y estado) y arranca el servidor.
CMD ["sh", "-c", "python sever.py migrate && exec python sever.py"]

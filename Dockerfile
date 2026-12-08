# EQUIA - Ecos de Leyenda: servidor online (y el juego) para Render u otro alojamiento con Docker
FROM python:3.12-slim

WORKDIR /app
COPY requirements.txt /app/
RUN pip install --no-cache-dir -r requirements.txt
COPY . /app

# DATABASE_URL (Neon) y GOOGLE_CLIENT_ID se ponen en el panel del alojamiento, nunca aqui
ENV PYTHONUNBUFFERED=1 \
    PORT=8080 \
    EQUIA_DATA=/data
RUN mkdir -p /data

EXPOSE 8080
CMD ["python", "server.py"]

# Etap 1: front Angular budowany Bunem.
FROM oven/bun:1.4.2 AS web
WORKDIR /web
COPY web/package.json web/bun.lock ./
RUN bun install --frozen-lockfile
COPY web/ ./
RUN bun run build

# Etap 2: serwer używa wyłącznie biblioteki standardowej Pythona, więc nie ma kroku pip install.
FROM python:3-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 HOST=0.0.0.0 PORT=8790
WORKDIR /app
COPY serwer/ serwer/
COPY --from=web /web/dist/mobywatel/browser/ web/dist/mobywatel/browser/
RUN useradd --create-home --uid 10001 mobywatel && chown -R mobywatel /app
USER mobywatel
EXPOSE 8790
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD python3 -c "import os,urllib.request;urllib.request.urlopen('http://127.0.0.1:%s/api/health' % os.environ.get('PORT','8790'),timeout=4)"
CMD ["python3", "serwer/server.py"]

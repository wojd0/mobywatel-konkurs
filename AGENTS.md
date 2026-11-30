# mObywatel.ai prototype

## Structure

- `web/`: the frontend. It is an Angular app (standalone components, signals, zoneless change detection).
  - `web/src/app/features/phone/`: the app screen at `/aplikacja` and `/`.
  - `web/src/app/features/komputer/`: the computer screen at `/komputer`. It gets data through the znak transfer.
  - `web/src/app/shared/`: code for the two screens (znak codec, vehicle silhouettes, icons).
  - `web/public/assets/`: images.
- `serwer/`: the Python server. It uses only the Python standard library. It serves the frontend build and the `/api/` endpoints.
- `serwer/i18n/`: the UI dictionaries. The frontend loads them from `/api/i18n`.

## Tools

Bun is the JavaScript runtime and the package manager. Run all frontend commands with `bun` in `web/`. Keep `web/bun.lock` as the only lockfile.

## Frontend

Run these commands in `web/`:

1. Install the packages: `bun install`.
2. Build the app: `bun run build`. The output goes to `web/dist/mobywatel/browser`.
3. Run the unit tests: `bun run test`.
4. Run the linter: `bun run lint`. Fix all errors.

For development, run `./dev.sh` from the repository root. It starts the dev server and the Python server in watch mode. The Python server restarts when a `.py` or `.jsonl` file in `serwer/` changes. The dev server sends `/api/` requests to port 8790 (`web/proxy.conf.json`).

## Server

1. Build the frontend first.
2. Start the server from the repository root: `python3 serwer/server.py`. The default port is 8790.
3. To serve a different frontend folder, set `WEB_ROOT`. The old name `MOCKUP` also works.

The `serwer/start.sh` script does these steps without Docker. It loads `.env`, builds the frontend if the build is missing, and starts the server. Use `--build` to build the frontend again. Give a port as the last argument.

The server sends `index.html` for app paths, for example `/aplikacja`, `/komputer`, and `/de/aplikacja`. Angular does the routing. Paths that start with `/api/` and missing files with an extension get a 404 response.

## Docker

The `Dockerfile` has two stages. The `oven/bun` stage builds the frontend. The Python stage copies the build output and runs the server.

## Rules

- Keep the UI text in Polish in the code. The DOM translator in `web/src/app/core/i18n/` translates the UI text from the dictionaries.
- Add `data-t="0"` to elements that the translator must not change.
- Write README text in Polish.

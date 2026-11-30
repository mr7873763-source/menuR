"""Servidor local en Python puro (stdlib) para ejecutar api/comanda_core.py cuando uvicorn/fastapi no esten instalados."""

import json
import os
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)

import comanda_core as core  # noqa: E402


class ComandaHandler(BaseHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:
        return

    def _send_json(self, status_code: int, data: dict) -> None:
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0:
            return {}
        raw = self.rfile.read(length).decode("utf-8")
        try:
            data = json.loads(raw)
        except json.JSONDecodeError as exc:
            raise ValueError("JSON invalido en el cuerpo de la peticion") from exc
        if not isinstance(data, dict):
            raise ValueError("El cuerpo JSON debe ser un objeto")
        return data

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        query = parse_qs(parsed.query)

        try:
            if path == "/api/health":
                self._send_json(200, {"ok": True, "service": "ComandaFacil Python API"})
            elif path == "/api/bootstrap":
                self._send_json(200, core.obtener_bootstrap())
            elif path == "/api/files":
                self._send_json(200, {"archivos": core.listar_archivos()})
            elif path == "/api/files/read":
                nombre = (query.get("nombre") or [""])[0]
                self._send_json(200, core.leer_archivo(nombre))
            else:
                self._send_json(404, {"detail": "Ruta no encontrada"})
        except FileNotFoundError as exc:
            self._send_json(404, {"detail": str(exc)})
        except ValueError as exc:
            self._send_json(400, {"detail": str(exc)})
        except Exception as exc:
            self._send_json(500, {"detail": str(exc)})

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        try:
            payload = self._read_json()
            if path == "/api/session/login":
                res = core.iniciar_sesion(
                    str(payload.get("nickname", "")),
                    str(payload.get("fecha", "")),
                )
                self._send_json(200, res)
            elif path == "/api/files/write":
                res = core.escribir_archivo(
                    nombre=str(payload.get("nombre", "")),
                    texto=str(payload.get("texto", "")),
                    nickname=str(payload.get("nickname", "")),
                    fecha_str=str(payload.get("fecha", "")),
                )
                self._send_json(200, res)
            elif path == "/api/files/create":
                res = core.crear_archivo(
                    nombre=str(payload.get("nombre", "")),
                    texto=str(payload.get("texto", "")),
                    nickname=str(payload.get("nickname", "")),
                    fecha_str=str(payload.get("fecha", "")),
                )
                self._send_json(200, res)
            elif path == "/api/orders/preview":
                res = core.calcular_comanda(
                    numero_mesa=int(payload.get("numero_mesa", 0)),
                    items=payload.get("items") or [],
                    porcentaje_propina=int(payload.get("porcentaje_propina", 0)),
                    forma_pago=str(payload.get("forma_pago", "")),
                    nickname=str(payload.get("nickname", "")),
                    fecha_str=str(payload.get("fecha", "")),
                )
                self._send_json(200, res)
            elif path == "/api/orders":
                res = core.registrar_comanda(
                    numero_mesa=int(payload.get("numero_mesa", 0)),
                    items=payload.get("items") or [],
                    porcentaje_propina=int(payload.get("porcentaje_propina", 0)),
                    forma_pago=str(payload.get("forma_pago", "")),
                    nickname=str(payload.get("nickname", "")),
                    fecha_str=str(payload.get("fecha", "")),
                )
                self._send_json(200, res)
            else:
                self._send_json(404, {"detail": "Ruta no encontrada"})
        except FileNotFoundError as exc:
            self._send_json(404, {"detail": str(exc)})
        except FileExistsError as exc:
            self._send_json(409, {"detail": str(exc)})
        except (ValueError, TypeError, OSError) as exc:
            self._send_json(400, {"detail": str(exc)})
        except Exception as exc:
            self._send_json(500, {"detail": str(exc)})


def run() -> None:
    core.crear_archivos_iniciales()
    port = int(os.environ.get("PYTHON_API_PORT", "8787"))
    server = ThreadingHTTPServer(("127.0.0.1", port), ComandaHandler)
    print(f"ComandaFacil Python API listening on http://127.0.0.1:{port}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    run()

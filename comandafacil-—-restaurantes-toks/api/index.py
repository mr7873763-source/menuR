import os
import sys
from typing import List

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Permite importar comanda_core tanto desde la raiz (Vercel) como dentro de api/
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)

import comanda_core as core  # noqa: E402

app = FastAPI(
    title="ComandaFacil API - Restaurantes Toks",
    version="1.0.0",
    description="Backend REST en Python para ComandaFacil (Restaurantes Toks)",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SessionRequest(BaseModel):
    nickname: str = Field(..., min_length=1)
    fecha: str = Field(..., min_length=8)


class WriteFileRequest(BaseModel):
    nombre: str = Field(..., min_length=1)
    texto: str = Field(..., min_length=1)
    nickname: str = Field(..., min_length=1)
    fecha: str = Field(..., min_length=8)


class CreateFileRequest(BaseModel):
    nombre: str = Field(..., min_length=1)
    texto: str = Field(default="")
    nickname: str = Field(..., min_length=1)
    fecha: str = Field(..., min_length=8)


class OrderItemRequest(BaseModel):
    platillo_id: int
    cantidad: int


class OrderRequest(BaseModel):
    numero_mesa: int
    items: List[OrderItemRequest]
    porcentaje_propina: int
    forma_pago: str
    nickname: str
    fecha: str


@app.get("/api/health")
def health():
    return {"ok": True, "service": "ComandaFacil Python API"}


@app.get("/api/bootstrap")
def bootstrap():
    return core.obtener_bootstrap()


@app.post("/api/session/login")
def login(payload: SessionRequest):
    try:
        return core.iniciar_sesion(payload.nickname, payload.fecha)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/api/files")
def list_files():
    return {"archivos": core.listar_archivos()}


@app.get("/api/files/read")
def read_file(nombre: str = Query(..., min_length=1)):
    try:
        return core.leer_archivo(nombre)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/files/write")
def write_file(payload: WriteFileRequest):
    try:
        return core.escribir_archivo(
            nombre=payload.nombre,
            texto=payload.texto,
            nickname=payload.nickname,
            fecha_str=payload.fecha,
        )
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/files/create")
def create_file(payload: CreateFileRequest):
    try:
        return core.crear_archivo(
            nombre=payload.nombre,
            texto=payload.texto,
            nickname=payload.nickname,
            fecha_str=payload.fecha,
        )
    except FileExistsError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except (ValueError, OSError) as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/orders/preview")
def preview_order(payload: OrderRequest):
    try:
        return core.calcular_comanda(
            numero_mesa=payload.numero_mesa,
            items=[item.model_dump() for item in payload.items],
            porcentaje_propina=payload.porcentaje_propina,
            forma_pago=payload.forma_pago,
            nickname=payload.nickname,
            fecha_str=payload.fecha,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/orders")
def create_order(payload: OrderRequest):
    try:
        return core.registrar_comanda(
            numero_mesa=payload.numero_mesa,
            items=[item.model_dump() for item in payload.items],
            porcentaje_propina=payload.porcentaje_propina,
            forma_pago=payload.forma_pago,
            nickname=payload.nickname,
            fecha_str=payload.fecha,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

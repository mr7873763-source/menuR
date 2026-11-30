import os
import re
from datetime import date
from typing import Any, Dict, List, Tuple

# ------------------ Datos generales del programa ------------------
LIMITE_MINUTOS = 10  # Minutos maximos para elegir una opcion del menu

# Matriz con las opciones del menu (3 filas y 2 columnas)
MATRIZ_MENU: List[List[str]] = [
    ["1. Leer archivo", "2. Escribir en archivo"],
    ["3. Crear archivo", "4. Tomar comanda"],
    ["5. Cambiar de usuario", "6. Salir"],
]

# Diccionario con los platillos del restaurante (numero: nombre)
PLATILLOS: Dict[int, str] = {
    1: "Chilaquiles verdes",
    2: "Enchiladas suizas",
    3: "Hamburguesa Toks",
    4: "Cafe de olla",
    5: "Jugo verde",
}

# Diccionario con los precios de cada platillo (numero: precio)
PRECIOS: Dict[int, int] = {
    1: 145,
    2: 165,
    3: 189,
    4: 45,
    5: 59,
}

FORMAS_PAGO: List[str] = ["Efectivo", "Tarjeta", "Transferencia"]

# Lista con los nombres de los archivos iniciales
ARCHIVOS_INICIALES: List[str] = [
    "menu.txt",
    "meseros.txt",
    "inventario.txt",
    "ticket_mesa_5.txt",
]

# Contenido de los 4 archivos que deben existir desde el inicio
CONTENIDO_INICIAL: Dict[str, str] = {
    "menu.txt": (
        "MENU RESTAURANTES TOKS\n"
        "1. Chilaquiles verdes $145\n"
        "2. Enchiladas suizas $165\n"
        "3. Hamburguesa Toks $189\n"
        "4. Cafe de olla $45\n"
        "5. Jugo verde $59\n"
    ),
    "meseros.txt": (
        "MESEROS DEL TURNO\n"
        "Carlos - Mesas 1 a 10\n"
        "Ana - Mesas 11 a 20\n"
        "Luis - Mesas 21 a 30\n"
    ),
    "inventario.txt": (
        "INVENTARIO DE COCINA\n"
        "Tortillas: 200 piezas\n"
        "Pollo: 15 kg\n"
        "Pan de hamburguesa: 60 piezas\n"
        "Cafe: 5 kg\n"
    ),
    "ticket_mesa_5.txt": (
        "TICKET COMANDAFACIL\n"
        "Fecha: 15/11/2026\n"
        "Mesa: 5\n"
        "2 x Chilaquiles verdes $290\n"
        "TOTAL A PAGAR: $323.4\n"
        "Forma de pago: Efectivo\n"
    ),
}

_INVALID_CHARS_RE = re.compile(r'[<>:"/\\|?*\x00-\x1f]')


def get_data_dir() -> str:
    """Devuelve el directorio de datos seguro (local ./data o /tmp en Vercel)."""
    custom_dir = os.environ.get("COMANDAFACIL_DATA_DIR")
    if custom_dir:
        base = custom_dir
    elif os.environ.get("VERCEL"):
        base = "/tmp/comandafacil_data"
    else:
        root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        base = os.path.join(root_dir, "data")
    os.makedirs(base, exist_ok=True)
    return base


def crear_archivos_iniciales(data_dir: str | None = None) -> str:
    """Crea los 4 archivos iniciales solo si todavia no existen."""
    base = data_dir or get_data_dir()
    os.makedirs(base, exist_ok=True)
    for nombre, contenido in CONTENIDO_INICIAL.items():
        ruta = os.path.join(base, nombre)
        try:
            with open(ruta, "x", encoding="utf-8") as archivo:
                archivo.write(contenido)
        except FileExistsError:
            pass
    return base


def arreglar_nombre(nombre: str) -> str:
    """Si el usuario no escribe .txt al final del nombre, se lo agrega."""
    limpio = nombre.strip()
    if not limpio.endswith(".txt"):
        limpio = limpio + ".txt"
    return limpio


def resolver_ruta_segura(nombre: str, data_dir: str | None = None) -> Tuple[str, str]:
    """Normaliza el nombre .txt y valida confinamiento estricto dentro de data_dir."""
    base = crear_archivos_iniciales(data_dir)
    crudo = nombre.strip()
    if not crudo:
        raise ValueError("El nombre del archivo no puede estar vacio")
    if "/" in crudo or "\\" in crudo or ".." in crudo:
        raise ValueError("El nombre tiene caracteres no permitidos")
    if _INVALID_CHARS_RE.search(crudo):
        raise ValueError("El nombre tiene caracteres no permitidos")

    nombre_final = arreglar_nombre(crudo)
    if nombre_final == ".txt":
        raise ValueError("El nombre del archivo no es valido")

    real_base = os.path.realpath(base)
    resolved = os.path.realpath(os.path.join(real_base, nombre_final))
    if not resolved.startswith(real_base + os.sep):
        raise ValueError("Ruta de archivo fuera del directorio permitido")

    return nombre_final, resolved


def parsear_fecha(texto: str) -> Tuple[int, int, int]:
    """Valida fecha en formato dd/mm/aaaa y la guarda en una tupla (dia, mes, anio)."""
    limpio = texto.strip()
    partes = limpio.split("/")
    if len(partes) != 3:
        raise ValueError("Formato incorrecto, ejemplo: 12/06/2026")
    try:
        dia = int(partes[0])
        mes = int(partes[1])
        anio = int(partes[2])
    except ValueError as exc:
        raise ValueError("Formato incorrecto, ejemplo: 12/06/2026") from exc

    if not (1 <= dia <= 31 and 1 <= mes <= 12 and anio >= 2000):
        raise ValueError("La fecha no es valida, revisa el dia, mes o anio")

    try:
        date(anio, mes, dia)
    except ValueError as exc:
        raise ValueError("La fecha no es valida en el calendario") from exc

    return (dia, mes, anio)


def fecha_texto(fecha: Tuple[int, int, int]) -> str:
    """Convierte la tupla (dia, mes, anio) a texto formateado como dd/mm/aaaa."""
    return f"{fecha[0]:02d}/{fecha[1]:02d}/{fecha[2]:04d}"


def validar_nickname(nickname: str) -> str:
    limpio = nickname.strip()
    if not limpio:
        raise ValueError("El nombre o nickname no puede ir vacio")
    if len(limpio) > 60:
        raise ValueError("El nickname no puede exceder 60 caracteres")
    return limpio


def iniciar_sesion(nickname: str, fecha_str: str) -> Dict[str, Any]:
    """Valida sesion, crea archivos iniciales y devuelve datos de bienvenida."""
    usuario = validar_nickname(nickname)
    fecha_tupla = parsear_fecha(fecha_str)
    crear_archivos_iniciales()
    bienvenida = "Bienvenido(a) a ComandaFacil, " + usuario.upper() + "!"
    return {
        "nickname": usuario,
        "fecha_tupla": list(fecha_tupla),
        "fecha_texto": fecha_texto(fecha_tupla),
        "bienvenida": bienvenida,
        "limite_minutos": LIMITE_MINUTOS,
        "matriz_menu": MATRIZ_MENU,
    }


def listar_archivos(data_dir: str | None = None) -> List[str]:
    """Lista los archivos .txt disponibles en el directorio de trabajo."""
    base = crear_archivos_iniciales(data_dir)
    existentes = {
        f
        for f in os.listdir(base)
        if f.endswith(".txt") and os.path.isfile(os.path.join(base, f))
    }
    ordenados = [f for f in ARCHIVOS_INICIALES if f in existentes]
    adicionales = sorted(f for f in existentes if f not in ARCHIVOS_INICIALES)
    return ordenados + adicionales


def leer_archivo(nombre: str, data_dir: str | None = None) -> Dict[str, Any]:
    """Opcion 1: abre y devuelve el contenido del archivo elegido."""
    nombre_final, ruta = resolver_ruta_segura(nombre, data_dir)
    try:
        with open(ruta, "r", encoding="utf-8") as archivo:
            contenido = archivo.read()
    except FileNotFoundError as exc:
        raise FileNotFoundError(
            f"Error: el archivo '{nombre_final}' no existe o esta mal escrito"
        ) from exc

    return {
        "nombre": nombre_final,
        "contenido": contenido,
        "lineas": len(contenido.splitlines()),
        "bytes": len(contenido.encode("utf-8")),
    }


def escribir_archivo(
    nombre: str,
    texto: str,
    nickname: str,
    fecha_str: str,
    data_dir: str | None = None,
) -> Dict[str, Any]:
    """Opcion 2: agrega texto a un archivo existente con la fecha y el usuario."""
    usuario = validar_nickname(nickname)
    fecha = parsear_fecha(fecha_str)
    texto_limpio = texto.strip()
    if not texto_limpio:
        raise ValueError("El texto a agregar no puede estar vacio")

    nombre_final, ruta = resolver_ruta_segura(nombre, data_dir)
    if not os.path.isfile(ruta):
        raise FileNotFoundError(
            f"Error: el archivo '{nombre_final}' no existe o esta mal escrito"
        )

    linea_registro = f"[Modificado el {fecha_texto(fecha)} por {usuario}] {texto_limpio}\n"
    with open(ruta, "a", encoding="utf-8") as archivo:
        archivo.write(linea_registro)

    with open(ruta, "r", encoding="utf-8") as archivo:
        contenido = archivo.read()

    return {
        "nombre": nombre_final,
        "linea_agregada": linea_registro.rstrip("\n"),
        "contenido": contenido,
        "mensaje": f"Se guardo el texto en {nombre_final}",
    }


def crear_archivo(
    nombre: str,
    texto: str,
    nickname: str,
    fecha_str: str,
    data_dir: str | None = None,
) -> Dict[str, Any]:
    """Opcion 3: crea un archivo nuevo con la fecha y el usuario."""
    usuario = validar_nickname(nickname)
    fecha = parsear_fecha(fecha_str)
    nombre_final, ruta = resolver_ruta_segura(nombre, data_dir)
    texto_limpio = texto.rstrip("\n")

    try:
        with open(ruta, "x", encoding="utf-8") as archivo:
            archivo.write(f"Creado el {fecha_texto(fecha)} por {usuario}\n")
            if texto_limpio:
                archivo.write(texto_limpio + "\n")
    except FileExistsError as exc:
        raise FileExistsError(
            f"Error: ya existe un archivo llamado {nombre_final}"
        ) from exc

    with open(ruta, "r", encoding="utf-8") as archivo:
        contenido = archivo.read()

    return {
        "nombre": nombre_final,
        "contenido": contenido,
        "mensaje": f"Archivo {nombre_final} creado",
    }


def calcular_comanda(
    numero_mesa: int,
    items: List[Dict[str, Any]],
    porcentaje_propina: int,
    forma_pago: str,
    nickname: str,
    fecha_str: str,
) -> Dict[str, Any]:
    """Calcula subtotal, descuento, IVA incluido, propina, folio y ticket exacto."""
    usuario = validar_nickname(nickname)
    fecha = parsear_fecha(fecha_str)

    if not isinstance(numero_mesa, int) or numero_mesa < 1 or numero_mesa > 30:
        raise ValueError("El numero de mesa debe estar entre 1 y 30")

    if not items or not isinstance(items, list):
        raise ValueError("Debes agregar al menos un platillo a la comanda")

    if porcentaje_propina not in (10, 15, 20):
        raise ValueError("La propina solo puede ser 10, 15 o 20")

    if forma_pago not in FORMAS_PAGO:
        raise ValueError("Forma de pago invalida. Elige Efectivo, Tarjeta o Transferencia")

    subtotal = 0.0
    detalle_texto = ""
    detalle_items: List[Dict[str, Any]] = []

    for entry in items:
        try:
            platillo_id = int(entry.get("platillo_id"))
            cantidad = int(entry.get("cantidad"))
        except (TypeError, ValueError) as exc:
            raise ValueError("Platillo o cantidad invalidos") from exc

        if platillo_id not in PLATILLOS:
            raise ValueError("El platillo elegido debe estar entre 1 y 5")
        if cantidad < 1 or cantidad > 20:
            raise ValueError("La cantidad debe estar entre 1 y 20")

        nombre_platillo = PLATILLOS[platillo_id]
        precio_unitario = PRECIOS[platillo_id]
        importe = precio_unitario * cantidad
        subtotal += importe
        detalle_texto += f"{cantidad} x {nombre_platillo} ${importe}\n"
        detalle_items.append(
            {
                "platillo_id": platillo_id,
                "nombre": nombre_platillo,
                "precio_unitario": precio_unitario,
                "cantidad": cantidad,
                "importe": importe,
            }
        )

    if subtotal > 1000:
        descuento = subtotal * 0.05
    else:
        descuento = 0.0

    total_con_descuento = subtotal - descuento
    propina = total_con_descuento * porcentaje_propina / 100.0
    iva_incluido = total_con_descuento - total_con_descuento / 1.16
    total_pagar = total_con_descuento + propina
    numero_despacho = numero_mesa * 1000 + int(total_pagar) % 1000

    fecha_fmt = fecha_texto(fecha)
    ticket = "TICKET COMANDAFACIL\n"
    ticket += f"Fecha: {fecha_fmt}\n"
    ticket += f"Mesero: {usuario}\n"
    ticket += f"Despacho No.: {numero_despacho}\n"
    ticket += f"Mesa: {numero_mesa}\n"
    ticket += detalle_texto
    ticket += f"Subtotal: ${round(subtotal, 2)}\n"
    ticket += f"Descuento: ${round(descuento, 2)}\n"
    ticket += f"IVA incluido: ${round(iva_incluido, 2)}\n"
    ticket += f"Propina {porcentaje_propina}%: ${round(propina, 2)}\n"
    ticket += f"TOTAL A PAGAR: ${round(total_pagar, 2)}\n"
    ticket += f"Forma de pago: {forma_pago}\n"

    return {
        "numero_mesa": numero_mesa,
        "mesero": usuario,
        "fecha": fecha_fmt,
        "fecha_tupla": list(fecha),
        "numero_despacho": numero_despacho,
        "items": detalle_items,
        "subtotal": round(subtotal, 2),
        "aplica_descuento": subtotal > 1000,
        "descuento": round(descuento, 2),
        "total_con_descuento": round(total_con_descuento, 2),
        "iva_incluido": round(iva_incluido, 2),
        "porcentaje_propina": porcentaje_propina,
        "propina": round(propina, 2),
        "total_pagar": round(total_pagar, 2),
        "forma_pago": forma_pago,
        "ticket": ticket,
    }


def registrar_comanda(
    numero_mesa: int,
    items: List[Dict[str, Any]],
    porcentaje_propina: int,
    forma_pago: str,
    nickname: str,
    fecha_str: str,
    data_dir: str | None = None,
) -> Dict[str, Any]:
    """Opcion 4: calcula la comanda y guarda el archivo ticket_mesa_<numero>.txt."""
    resultado = calcular_comanda(
        numero_mesa=numero_mesa,
        items=items,
        porcentaje_propina=porcentaje_propina,
        forma_pago=forma_pago,
        nickname=nickname,
        fecha_str=fecha_str,
    )
    nombre_archivo = f"ticket_mesa_{numero_mesa}.txt"
    _, ruta = resolver_ruta_segura(nombre_archivo, data_dir)
    with open(ruta, "w", encoding="utf-8") as archivo:
        archivo.write(resultado["ticket"])

    resultado["archivo"] = nombre_archivo
    resultado["mensaje"] = f"Ticket guardado en {nombre_archivo}"
    return resultado


def obtener_bootstrap(data_dir: str | None = None) -> Dict[str, Any]:
    """Devuelve catalogo inicial, matriz de menu y lista de archivos."""
    archivos = listar_archivos(data_dir)
    catalogo = [
        {
            "id": pid,
            "nombre": PLATILLOS[pid],
            "precio": PRECIOS[pid],
        }
        for pid in sorted(PLATILLOS.keys())
    ]
    return {
        "matriz_menu": MATRIZ_MENU,
        "platillos": catalogo,
        "formas_pago": FORMAS_PAGO,
        "limite_minutos": LIMITE_MINUTOS,
        "archivos": archivos,
    }

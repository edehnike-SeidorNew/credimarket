"""
PDF de resumen del sistema de Credimarket Financiero: qué hace cada pantalla, cómo se trabaja y en qué estado está.
Sin precios por el momento. Misma plantilla que los resúmenes de EzMel y Carnes Rosales, con los colores de Credimarket.

Uso:
  pip install reportlab pillow
  python capturar.py          (con la demo corriendo en el puerto 3010; saca las capturas)
  python build_resumen.py
"""
import os
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import (BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer, Table,
                                TableStyle, Image, KeepTogether, HRFlowable, CondPageBreak, PageBreak)
from reportlab.lib.utils import ImageReader
from reportlab.graphics.shapes import Drawing, PolyLine
from PIL import Image as PILImage

AQUI = os.path.dirname(os.path.abspath(__file__))
CAPTURAS = os.path.join(AQUI, "capturas")
TMP = os.path.join(AQUI, "_tmp")
LOGO = os.path.join(AQUI, "..", "..", "public", "logo.png")
OUT = os.path.join(AQUI, "Credimarket-resumen-sistema.pdf")
os.makedirs(TMP, exist_ok=True)

NAVY = colors.HexColor("#134683")
BLUE = colors.HexColor("#1B5FAD")
ACCENT = colors.HexColor("#A9CBEE")
INK = colors.HexColor("#0c111c")
MUTED = colors.HexColor("#64748b")
LINE = colors.HexColor("#c9dcf0")
GREEN = colors.HexColor("#27AE60")
SOFT = colors.HexColor("#E8F3FD")
AZUL_HEX = "#1B5FAD"

W, H = A4
M = 22 * mm
CONTENT_W = W - 2 * M

kicker = ParagraphStyle("kicker", fontName="Helvetica-Bold", fontSize=8.5, textColor=ACCENT, leading=11)
title = ParagraphStyle("title", fontName="Helvetica-Bold", fontSize=24, textColor=colors.white, leading=29)
sub = ParagraphStyle("sub", fontName="Helvetica", fontSize=11, textColor=colors.HexColor("#dbeafb"), leading=15)
h2 = ParagraphStyle("h2", fontName="Helvetica-Bold", fontSize=15, textColor=NAVY, leading=19, spaceBefore=14)
body = ParagraphStyle("body", fontName="Helvetica", fontSize=9.6, textColor=colors.HexColor("#334155"), leading=14)
small = ParagraphStyle("small", fontName="Helvetica", fontSize=8.6, textColor=MUTED, leading=12)
caption = ParagraphStyle("caption", fontName="Helvetica-Oblique", fontSize=8.4, textColor=MUTED, leading=11, spaceBefore=4, spaceAfter=10)
item = ParagraphStyle("item", parent=body, leftIndent=11, bulletIndent=0)
check_t = ParagraphStyle("check_t", fontName="Helvetica-Bold", fontSize=10, textColor=INK, leading=13)
check_d = ParagraphStyle("check_d", fontName="Helvetica", fontSize=9, textColor=MUTED, leading=12.5)
chip = ParagraphStyle("chip", fontName="Helvetica-Bold", fontSize=8.2, textColor=BLUE, leading=11, alignment=2)
que_es = ParagraphStyle("que_es", parent=body, fontSize=10, leading=14.5)
mini = ParagraphStyle("mini", fontName="Helvetica-Bold", fontSize=8.4, textColor=BLUE, leading=11, spaceBefore=6, spaceAfter=3)


def tick():
    d = Drawing(11, 11)
    d.add(PolyLine([1, 5.5, 4.2, 2, 10, 9.5], strokeColor=GREEN, strokeWidth=1.8, strokeLineCap=1, strokeLineJoin=1))
    return d


def heading(text):
    return [Paragraph(text, h2), HRFlowable(width="100%", thickness=2, color=BLUE, spaceBefore=3, spaceAfter=9)]


def bullet(label, text):
    return Paragraph(f'<font color="{AZUL_HEX}">•</font>&nbsp;&nbsp;<b>{label}</b> — {text}', item)


def punto(text):
    return Paragraph(f'<font color="{AZUL_HEX}">•</font>&nbsp;&nbsp;{text}', item)


def check(titulo, desc):
    inner = [Paragraph(titulo, check_t), Paragraph(desc, check_d)]
    t = Table([[tick(), inner]], colWidths=[8 * mm, CONTENT_W - 8 * mm])
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0),
                           ("BOTTOMPADDING", (0, 0), (-1, -1), 6), ("TOPPADDING", (0, 0), (-1, -1), 0)]))
    return t


def status_line(text):
    t = Table([[tick(), Paragraph(text, body)]], colWidths=[8 * mm, CONTENT_W - 8 * mm])
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0),
                           ("BOTTOMPADDING", (0, 0), (-1, -1), 5), ("TOPPADDING", (0, 0), (-1, -1), 0)]))
    return t


def prepare(nombre, recorte=None, calidad=86):
    """Pasa la captura a JPEG liviano (y la recorta si hace falta) para no inflar el PDF."""
    src = os.path.join(CAPTURAS, nombre)
    dst = os.path.join(TMP, os.path.splitext(nombre)[0] + ".jpg")
    im = PILImage.open(src).convert("RGB")
    if recorte:
        im = im.crop(recorte)
    im.save(dst, "JPEG", quality=calidad, optimize=True)
    return dst


def framed(path, width_mm):
    iw, ih = ImageReader(path).getSize()
    w = width_mm * mm
    img = Image(path, width=w, height=w * ih / iw)
    frame = Table([[img]], colWidths=[w + 4])
    frame.setStyle(TableStyle([("BOX", (0, 0), (-1, -1), 0.6, LINE), ("LEFTPADDING", (0, 0), (-1, -1), 2),
                               ("RIGHTPADDING", (0, 0), (-1, -1), 2), ("TOPPADDING", (0, 0), (-1, -1), 2),
                               ("BOTTOMPADDING", (0, 0), (-1, -1), 2)]))
    frame.hAlign = "LEFT"
    return frame


def figure(path, text, width_mm=160):
    return [framed(path, width_mm), Paragraph(text, caption)]


def barra(numero, nombre, ruta):
    """Cabecera de cada pantalla: número, nombre y dónde está en el menú."""
    t = Table([[Paragraph(f"{numero}.&nbsp;&nbsp;{nombre}", ParagraphStyle("pn", fontName="Helvetica-Bold", fontSize=12, textColor=NAVY, leading=15)),
                Paragraph(ruta, chip)]], colWidths=[CONTENT_W - 62 * mm, 62 * mm])
    t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), SOFT), ("LINEBEFORE", (0, 0), (0, -1), 3, BLUE),
                           ("LEFTPADDING", (0, 0), (-1, -1), 10), ("RIGHTPADDING", (0, 0), (-1, -1), 10),
                           ("TOPPADDING", (0, 0), (-1, -1), 7), ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
                           ("VALIGN", (0, 0), (-1, -1), "MIDDLE")]))
    return t


def pantalla(numero, nombre, ruta, resumen, puntos, capturas):
    """Una pantalla completa: cabecera, qué es, qué se puede hacer y la/s captura/s."""
    bloque = [barra(numero, nombre, ruta), Spacer(1, 6), Paragraph(resumen, que_es), Paragraph("QUÉ SE PUEDE HACER", mini)]
    for p_ in puntos:
        bloque.append(punto(p_))
        bloque.append(Spacer(1, 1.5))
    bloque.append(Spacer(1, 6))
    out = [KeepTogether(bloque + figure(*capturas[0]))]
    for c in capturas[1:]:
        out.append(KeepTogether(figure(*c)))
    out.append(Spacer(1, 10))
    return out


def header_block():
    logo = Image(LOGO, width=26 * mm, height=26 * mm * 1047 / 1320)
    logo_box = Table([[logo]], colWidths=[30 * mm])
    logo_box.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), colors.white), ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                                  ("TOPPADDING", (0, 0), (-1, -1), 3), ("BOTTOMPADDING", (0, 0), (-1, -1), 3)]))
    inner = [Spacer(1, 12), Paragraph("RESUMEN DEL SISTEMA · DETALLE DE CADA PANTALLA", kicker), Spacer(1, 6),
             Paragraph("Credimarket Financiero — Solicitudes, legajos, contratos, cartera y cobranzas", title), Spacer(1, 8),
             Paragraph("Qué hace cada pantalla, cómo se trabaja de la solicitud al cobro y en qué estado está la plataforma.", sub),
             Spacer(1, 14)]
    t = Table([[inner, logo_box]], colWidths=[CONTENT_W - 36 * mm, 34 * mm])
    t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), NAVY), ("LEFTPADDING", (0, 0), (-1, -1), 18),
                           ("RIGHTPADDING", (0, 0), (-1, -1), 12), ("TOPPADDING", (0, 0), (-1, -1), 10),
                           ("BOTTOMPADDING", (0, 0), (-1, -1), 10), ("VALIGN", (0, 0), (0, 0), "TOP"),
                           ("VALIGN", (1, 0), (1, 0), "MIDDLE")]))
    return t


def footer(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(LINE)
    canvas.line(M, 16 * mm, W - M, 16 * mm)
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(MUTED)
    canvas.drawString(M, 11.5 * mm, "Resumen del sistema — Credimarket Financiero.")
    canvas.drawRightString(W - M, 11.5 * mm, f"Página {doc.page}")
    canvas.restoreState()


# ── Capturas (2160 x 1350). Se recorta el espacio vacío de abajo cuando sobra ──
IMG = {
    "login": prepare("01-login.png"),
    "solicitar": prepare("02-solicitar.png"),
    "solicitudes": prepare("03-solicitudes.png", (0, 0, 2160, 640)),
    "solicitud_detalle": prepare("04-solicitud-detalle.png"),
    "legajos": prepare("05-legajos.png"),
    "contratos": prepare("06-contratos.png"),
    "central": prepare("07-central-deudores.png", (0, 0, 2160, 560)),
    "scoring": prepare("08-scoring.png", (0, 0, 2160, 980)),
    "mensajes": prepare("09-mensajes.png"),
    "tasas": prepare("10-tasas.png"),
    "cotizador": prepare("17-cotizador.png"),
    "clientes": prepare("11-clientes.png"),
    "ficha": prepare("12-ficha-cliente.png"),
    "prestamos": prepare("13-prestamos.png", (0, 0, 2160, 900)),
    "cobranzas": prepare("14-cobranzas.png"),
    "cronograma": prepare("14b-cronograma.png"),
    "cancelados": prepare("15-cancelados.png", (0, 0, 2160, 820)),
    "historial": prepare("16-historial-cliente.png"),
    "documentos": prepare("18-historial-documentos.png"),
    "tablero": prepare("19-reportes.png"),
    "usuarios": prepare("20-usuarios.png"),
    "config": prepare("21-configuracion.png"),
    "asistente": prepare("22-asistente.png"),
}

story = [header_block(), Spacer(1, 6)]

# ───────────────────────── Qué es ─────────────────────────
story += heading("Qué es")
story.append(Paragraph(
    "Una plataforma web para Credimarket Financiero que ordena todo el recorrido de un préstamo: el cliente completa una solicitud de evaluación, "
    "el equipo la revisa con el scoring y la situación en el Banco Central, arma el legajo y el contrato, y la plataforma lleva el préstamo con sus cuotas, "
    "los avisos de vencimiento, los cobros y los recibos. Se usa desde la computadora, la tablet o el celular, con usuario y contraseña, "
    "y todo sale con la marca de Credimarket (logo, colores, contratos y documentos).", body))
story.append(Spacer(1, 4))
story.append(Paragraph(
    "Este documento describe qué hace cada pantalla. Hoy se muestra en <b>modo de demostración</b>: funciona completa, con datos de ejemplo guardados en el navegador, "
    "sin base de datos todavía.", body))

# ───────────────────────── Recorrido ─────────────────────────
story += heading("Cómo se trabaja: de la solicitud al cobro")
for label, text in [
    ("1. El cliente pide una evaluación", "completa el <b>formulario público</b> (el mismo de Credimarket, pasado a la plataforma) desde su celular, sin necesidad de usuario."),
    ("2. La solicitud llega a la bandeja", "aparece en <b>Solicitudes</b>, la pantalla de inicio del equipo, como «Pendiente de revisión»."),
    ("3. Se evalúa", "al abrirla se ven sus datos, la cuota orientativa y el <b>scoring</b> (antecedentes comerciales, historial propio y Central de deudores del BCRA) con un monto sugerido."),
    ("4. Se aprueba o se rechaza", "al aprobar nace el <b>cliente</b> en la cartera, con la cuenta donde cobrará el préstamo."),
    ("5. Se arma el legajo", "los datos del cliente ya vienen cargados; se agrega la documentación y se descarga en Word, PDF o Excel."),
    ("6. Se arma el contrato", "con el cliente, el monto, las cuotas y las tasas del perfil ya cargados; se descarga el <b>contrato de mutuo y el pagaré</b>."),
    ("7. Nace el préstamo", "al emitir el contrato queda el <b>préstamo</b> en la cartera, con su cuota fija y todas las fechas de vencimiento, y los documentos guardados en el historial."),
    ("8. Se avisa y se cobra", "en <b>Cobranzas</b> se ven las cuotas vencidas, las que vencen hoy y las próximas; se avisa al cliente por WhatsApp, se registra el pago y se emite el <b>recibo</b>."),
    ("9. Se hace seguimiento", "el <b>Tablero</b> resume la cartera y la mora; al terminar de pagar, el préstamo pasa a <b>Cancelados</b> y, si el cliente pagó bien, se lo puede captar de nuevo."),
]:
    story.append(bullet(label, text))
    story.append(Spacer(1, 3.5))

# ───────────────────────── Mapa de pantallas ─────────────────────────
story.append(CondPageBreak(70 * mm))
story += heading("Pantallas de la plataforma")
story.append(Paragraph("Menú lateral (se puede plegar, o ubicar a la derecha o arriba desde Configuración). En el celular el menú es desplegable. "
                       "En las páginas siguientes se explica cada una, con su captura.", body))
story.append(Spacer(1, 6))
mapa = [
    ("Acceso y solicitudes", "Ingreso · Solicitud de evaluación (formulario público) · Solicitudes"),
    ("Documentación", "Legajos · Contratos"),
    ("Evaluación y tasas", "Central de deudores · Scoring de clientes · Mensajes · Tasas · Cotizador de interés"),
    ("Gestión de la cartera", "Cartera de clientes · Préstamos y cuotas · Cobranzas y vencimientos · Historial de cancelados · Historial del cliente · Historial de documentos · Tablero y reportes"),
    ("Administración", "Usuarios y permisos · Configuración · Asistente de IA"),
]
for a, b in mapa:
    story.append(bullet(a, b))
    story.append(Spacer(1, 3))

# ───────────────────────── Parte 1 ─────────────────────────
story.append(CondPageBreak(175 * mm))
story += heading("Parte 1 · Acceso y solicitudes")
story += pantalla(1, "Ingreso", "Pantalla de acceso",
    "Es la puerta de la plataforma: el equipo ingresa con su email y contraseña. Lleva el logo de Credimarket y una imagen de la marca.",
    [
        "Ingresar con email y contraseña. En la demostración entra cualquier usuario; con la base de datos conectada cada persona tiene su cuenta y su rol.",
        "Con la base de datos suma recuperación de contraseña por email y alta de usuarios por invitación del administrador.",
        "La pantalla se puede cambiar desde Configuración: hay estilos (con foto de fondo o simple), se elige la imagen y se ve en grande antes de usarla.",
    ],
    [(IMG["login"], "Ingreso: logo y color de la marca, con acceso por email y contraseña. En la demo entra cualquier usuario.")])

story += pantalla(2, "Solicitud de evaluación (formulario público)", "Enlace público · no requiere usuario",
    "Es el formulario que completa el cliente para pedir una evaluación crediticia. Reproduce el formulario de Credimarket, con su texto informativo, el WhatsApp oficial y los datos de la empresa, "
    "y se completa desde el celular sin crear cuenta.",
    [
        "<b>Siete bloques en un solo formulario:</b> datos personales, solicitud de crédito (monto, destino, cuotas), trabajo e ingresos, gastos y deudas, referencias y autorización, documentación que luego se envía por WhatsApp, y declaración y consentimiento.",
        "Pregunta inicial para confirmar que leyó la información y quiere continuar; si elige que no, el formulario se detiene.",
        "Campos obligatorios marcados, con validación de DNI, CUIL/CUIT, email, teléfono y fechas, y mensajes de error claros junto a cada campo.",
        "Calendario con los colores de la plataforma (se abre al tocar cualquier parte del campo) con selector de mes y año, pensado para cargar la fecha de nacimiento.",
        "Al final se confirma con la frase de consentimiento (hay un botón «Completar con mis datos» que la arma sola) y se envía.",
        "Pantalla de agradecimiento «Recibimos tu solicitud» y aviso de que la empresa le indicará por WhatsApp qué documentos enviar. Además recuerda no compartir claves, PIN ni códigos.",
    ],
    [(IMG["solicitar"], "Formulario de solicitud de evaluación: encabezado con los datos de la empresa y el WhatsApp oficial, y los bloques de preguntas.")])

story += pantalla(3, "Solicitudes (pantalla de inicio)", "Menú › Solicitudes",
    "Es la bandeja donde llegan las solicitudes que completan los clientes. Es la primera pantalla al ingresar, para tener a la vista las pendientes.",
    [
        "Lista con fecha, solicitante, DNI, monto pedido, cuotas y estado (pendiente de revisión, aprobada o rechazada). Arriba se ve cuántas están pendientes.",
        "Tocar una fila abre el detalle de la solicitud. Hay un acceso directo al formulario público.",
        "Cada solicitud nueva que completa un cliente aparece acá al instante.",
    ],
    [(IMG["solicitudes"], "Bandeja de solicitudes recibidas, con las pendientes de revisión.")])

_k = figure(IMG["solicitud_detalle"], "Detalle de una solicitud: datos del solicitante, cuota orientativa con el perfil Estándar y el scoring con su monto sugerido. Desde acá se aprueba o se rechaza.")
_k.append(Paragraph("QUÉ MUESTRA EL DETALLE", mini))
for p_ in [
    "<b>Datos del solicitante:</b> DNI, teléfono, email, domicilio, situación laboral, ingreso mensual, monto pedido, cuotas preferidas y destino del crédito.",
    "<b>Cuota orientativa</b> con las tasas del perfil Estándar y qué porcentaje del ingreso declarado representa.",
    "<b>Scoring:</b> los puntos y la categoría, el monto sugerido y el desglose de los tres componentes (antecedentes comerciales, historial de pagos propio y Central de deudores).",
    "<b>Rechazar</b> o <b>Aprobar y crear el cliente</b>. Al aprobar, el cliente nace en la cartera con la cuenta de cobro que informó, y aparecen los accesos para <b>ver el cliente</b>, <b>armar el legajo</b> y <b>armar el contrato</b>, con los datos ya cargados.",
]:
    _k.append(punto(p_))
    _k.append(Spacer(1, 1.5))
story.append(KeepTogether(_k))
story.append(Spacer(1, 10))

# ───────────────────────── Parte 2 ─────────────────────────
story.append(CondPageBreak(175 * mm))
story += heading("Parte 2 · Documentación")
story += pantalla(4, "Legajos", "Menú › Legajos",
    "Arma el legajo de cada cliente: sus datos, la documentación que presentó y las observaciones, en un documento listo para guardar o imprimir con el logo de Credimarket.",
    [
        "<b>Crear legajo en tres pasos:</b> 1) datos de la persona, 2) documentación, 3) revisión y descarga.",
        "<b>Datos de la persona:</b> nombre y apellido, N.º de préstamo, DNI, fecha de apertura, teléfono, email, dirección, código postal, dos referencias y la referencia laboral (solo monotributistas), el monto del préstamo, los servicios que acreditan el domicilio (luz, gas, agua, internet, telefonía y otros, con titular, fecha y observaciones) y observaciones generales.",
        "<b>Documentación:</b> se adjuntan las imágenes o PDF de cada categoría (captura del DNI frente y dorso, recibo de haberes, servicios, comprobantes de transferencias enviadas y capturas varias), con una observación por categoría y vista previa ampliable.",
        "<b>Revisión y descarga:</b> se revisa todo junto y se descarga el legajo en <b>Word, PDF o Excel</b>.",
        "Si se llega desde una solicitud aprobada, los datos del cliente ya vienen completos; al descargar el legajo, el cliente queda con <b>documentación y referencias completas</b> en su ficha.",
        "<b>Cargar legajo:</b> permite volver a abrir un legajo ya generado en PDF para corregirlo o completarlo sin empezar de cero.",
    ],
    [(IMG["legajos"], "Legajo, paso 1: datos generales y personales, referencias, monto del préstamo y servicios. A la derecha, el acceso a «Cargar legajo».")])

story += pantalla(5, "Contratos", "Menú › Contratos",
    "Genera el contrato de mutuo y el pagaré de Credimarket, y también la refinanciación y la anulación, con los datos del cliente y las tasas del negocio ya cargados. "
    "El texto es el contrato vigente, adaptado a Credimarket (Mercado de Créditos Financieros S.A.S. como mutuante).",
    [
        "<b>Tres tipos de documento:</b> contrato de mutuo y pagaré, refinanciación y anulación.",
        "<b>Cotización integrada:</b> se ingresa el importe, las cuotas (de 2 a 12) y el perfil (Estándar o Preferencial) y un botón completa la cuota, el total, las tasas, el punitorio y las fechas con las mismas tasas del Cotizador. Después se puede ajustar cualquier dato a mano.",
        "<b>Datos del mutuario:</b> nombre, DNI, domicilio, email y CBU o alias. Un selector de <b>cliente de la cartera</b> completa todo de una vez.",
        "<b>Objeto, devolución y tasas:</b> importe a prestar y suma total, cantidad de cuotas (mensual, quincenal o semanal), importe por cuota, fecha de inicio, TNA, TEM, TEA, CFTEA con IVA, interés punitorio, total de intereses compensatorios e IVA sobre intereses, que se calculan solos.",
        "<b>Fiador o garante</b> opcional.",
        "<b>Contrato final:</b> vista previa del contrato y descarga en Word (contrato y pagaré).",
        "<b>Al emitirlo nace el préstamo</b> en la cartera, con su cuota fija y sus fechas, y el contrato y el pagaré quedan en el historial de documentos del cliente. El número de contrato es el del próximo préstamo.",
    ],
    [(IMG["contratos"], "Contrato, paso 1: tipo de documento, cotización con las tasas de Credimarket y datos del mutuario, con el selector de cliente de la cartera.")])

# ───────────────────────── Parte 3 ─────────────────────────
story.append(CondPageBreak(175 * mm))
story += heading("Parte 3 · Evaluación y tasas")
story += pantalla(6, "Central de deudores", "Menú › Central de deudores",
    "Consulta la situación crediticia de una persona o empresa en el sistema financiero, con los datos oficiales del Banco Central (BCRA).",
    [
        "Se escribe el CUIT, CUIL o CDI y se consulta en el momento.",
        "Muestra la <b>situación</b> en cada entidad, la deuda informada, la evolución de los <b>últimos 24 meses</b> y los <b>cheques rechazados</b>.",
        "Los datos se consultan al instante y <b>no se guardan</b> en la plataforma.",
        "En celular y tablet los resultados se ven como tarjetas.",
    ],
    [(IMG["central"], "Central de deudores: se ingresa el CUIT / CUIL / CDI y se consulta en el momento.")])

story += pantalla(7, "Scoring de clientes", "Menú › Scoring de clientes",
    "Analiza el riesgo de un DNI con un puntaje propio de 0 a 1000. Combina tres fuentes y devuelve una categoría y un monto sugerido para prestar.",
    [
        "<b>Antecedentes comerciales</b> (hasta 400 puntos): score, deuda informada, consultas de los últimos 90 días, juicios y cheques rechazados.",
        "<b>Historial de pagos propio</b> (hasta 400 puntos): cuántas cuotas pagó en término con Credimarket.",
        "<b>Central de deudores</b> (hasta 200 puntos): la situación en el BCRA y en cuántas entidades.",
        "<b>Categoría:</b> Excelente, Bueno, Regular o Riesgoso, con el <b>monto sugerido</b>. Si es riesgoso, la plataforma no recomienda otorgar el préstamo.",
        "Botones para <b>guardar el análisis en el legajo</b>, ver la ficha del cliente y abrir la Central de deudores para el detalle.",
        "En la demostración los antecedentes son datos de ejemplo; hay DNI de muestra para probar.",
    ],
    [(IMG["scoring"], "Scoring de un cliente: antecedentes comerciales, situación en el BCRA y resultado con el monto sugerido.")])

story += pantalla(8, "Mensajes", "Menú › Mensajes",
    "Arma el mensaje de WhatsApp con la propuesta para el cliente, listo para copiar o abrir en WhatsApp, y permite crear mensajes propios.",
    [
        "<b>Mensaje al cliente:</b> se carga el monto aprobado, el perfil (Estándar o Preferencial), la comisión de otorgamiento (con o sin IVA) y las cuotas que se ofrecen, y el mensaje se arma solo: resultado preaprobado, monto, cuánto recibe en su cuenta, planes de cuotas fijas y próximos pasos.",
        "Calcula cuánto recibe realmente el cliente después de la comisión.",
        "<b>Copiar mensaje</b> o <b>Abrir en WhatsApp</b>.",
        "<b>Mensaje personalizado:</b> el equipo escribe su propio texto cuando necesita otro mensaje, y queda guardado para reutilizarlo.",
    ],
    [(IMG["mensajes"], "Mensajes: datos de la propuesta y el mensaje de WhatsApp que ve el cliente.")])

story += pantalla(9, "Tasas", "Menú › Tasas",
    "Muestra las tasas de Credimarket según el perfil del cliente y la cantidad de cuotas. Son las que usan el Cotizador, los Contratos, los Mensajes y los préstamos de la cartera, para que todo salga con el mismo cálculo.",
    [
        "<b>Dos perfiles:</b> Estándar (cliente nuevo aprobado, con ingresos y capacidad de pago verificados) y Preferencial.",
        "Para cada plazo de 2 a 12 cuotas: tasa nominal anual con y sin IVA, cuota por un monto de ejemplo, total a devolver y CFTEA.",
        "Cuadro comparativo de los dos perfiles, plazo por plazo.",
        "Notas claras de cómo se calcula: sistema francés con cuota fija, tasa mensual igual a la TNA con IVA dividida en 12, IVA incluido en la cuota.",
    ],
    [(IMG["tasas"], "Tasas del perfil Estándar por cantidad de cuotas, con la cuota, el total a devolver y el CFTEA.")])

story += pantalla(10, "Cotizador de interés", "Menú › Cotizador de interés",
    "Cotiza un préstamo con las tasas del negocio y arma la propuesta para el cliente. Con la opción elegida se pasa directo a Contratos.",
    [
        "Se ingresa el monto, el rango de cuotas a ofrecer (de 2 a 12) y, de manera opcional, la <b>cuota máxima aprobada</b>: los planes con una cuota mayor quedan fuera de la propuesta.",
        "<b>Cálculo de la tasa:</b> por perfil y plazo, o una tasa única. Con la configuración de las escalas Estándar y Preferencial a la vista.",
        "<b>Comisión de otorgamiento</b> en porcentaje o monto fijo, con o sin IVA; se muestra cuánto recibe el cliente en su cuenta.",
        "Tabla de opciones con la cuota fija, el total a devolver, la tasa anual con IVA, la TNA sin IVA y el CFTEA; al tocar una fila se ve su detalle.",
        "<b>Mensaje para el cliente</b> ya armado, y el botón <b>Hacer contrato con esta opción</b>.",
    ],
    [(IMG["cotizador"], "Cotizador en tres columnas: datos del préstamo, opciones para el cliente y el mensaje listo para copiar, con el detalle debajo y el botón para pasar a Contratos.")])

# ───────────────────────── Parte 4 ─────────────────────────
story.append(CondPageBreak(175 * mm))
story += heading("Parte 4 · Gestión de la cartera")
story += pantalla(11, "Cartera de clientes", "Menú › Cartera de clientes",
    "Lista de todos los clientes con su estado y la cantidad de préstamos. Es el punto de partida para ver la ficha de cada uno.",
    [
        "Listado con nombre, email, DNI, estado (activo o en mora) y préstamos.",
        "<b>Crear cliente</b> a mano, para quien no llegó por la solicitud.",
        "Tocar un cliente abre su <b>ficha</b> en el panel de la derecha.",
    ],
    [(IMG["clientes"], "Cartera de clientes: lista con el estado de cada uno.")])

_k = figure(IMG["ficha"], "Ficha del cliente: datos personales, situación laboral y el contrato de mutuo y pagaré vigente.")
_k.append(Paragraph("QUÉ MUESTRA LA FICHA", mini))
for p_ in [
    "Datos personales, contacto, domicilio y situación laboral.",
    "<b>Contrato de mutuo y pagaré:</b> importe prestado, total a devolver, cuotas, importe por cuota, fecha del contrato, primera cuota y vencimiento del pagaré.",
]:
    _k.append(punto(p_))
    _k.append(Spacer(1, 1.5))
story.append(KeepTogether(_k))
story.append(Spacer(1, 10))

story += pantalla(12, "Préstamos y cuotas", "Menú › Préstamos y cuotas",
    "Seguimiento de cada préstamo: alta, edición, refinanciación y estado de las cuotas.",
    [
        "Filtros para ver los activos, los que están en mora o todos.",
        "Para cada préstamo: número, cliente, DNI, capital, cuota, avance (cuotas pagas sobre el total), próximo vencimiento y estado (al día o en mora con los días de atraso).",
        "<b>Alta de préstamo</b> a mano, con las tasas de Credimarket: perfil, plazo (2 a 12 cuotas) y fecha; muestra el total, la TNA, el CFTEA y la cuota antes de confirmar.",
        "Tocar un préstamo abre su detalle con el cronograma de cuotas, y desde ahí se <b>refinancia</b> con las tasas del perfil.",
        "Los préstamos que nacen de un contrato aparecen solos, con la misma cuota y las mismas fechas del contrato.",
    ],
    [(IMG["prestamos"], "Préstamos y cuotas: avance, próximo vencimiento y estado de cada préstamo.")])

story += pantalla(13, "Cobranzas y vencimientos", "Menú › Cobranzas y vencimientos",
    "El tablero diario de cobranza: todo lo que hay que cobrar, ordenado en tres columnas, con el aviso previo al cliente. Cada cuota es una tarjeta, para ver mucho de un vistazo.",
    [
        "<b>Resumen arriba:</b> total para cobrar hoy, clientes en mora, cuotas por avisar y lo cobrado en el mes.",
        "<b>Agenda diaria en tres columnas:</b> vencidas (con los días de atraso), vencen hoy y avisos previos (de 2 o 3 días antes, a elección). Cada columna suma su importe.",
        "Cada tarjeta lleva el cliente, DNI, número de préstamo, cuota y vencimiento, y dos botones: <b>Avisar</b> o <b>Recordar</b> (abre WhatsApp con el mensaje armado, con el alias de cobro) y <b>Cobrar</b>.",
        "<b>Registrar el pago:</b> se elige el medio (transferencia o efectivo), se confirma y se emite el <b>recibo</b> numerado, que queda guardado y se puede abrir e imprimir.",
        "<b>Cronograma de vencimientos:</b> las cuotas de los próximos meses, un mes por columna con lo que falta cobrar, y la posibilidad de cobrar una cuota adelantada.",
        "<b>Recibos emitidos:</b> historial con el número, la fecha, el cliente, la cuota, el medio y el importe.",
        "Tocar un cliente abre su ficha completa sin salir de la pantalla.",
    ],
    [(IMG["cobranzas"], "Agenda diaria: vencidas, vencen hoy y avisos previos, en tarjetas por columna."),
     (IMG["cronograma"], "Cronograma de vencimientos: un mes por columna, con lo que falta cobrar de cada uno.")])

story += pantalla(14, "Historial de cancelados", "Menú › Historial de cancelados",
    "Los préstamos que ya terminaron de pagarse o que se refinanciaron, para volver a captar a los clientes que pagaron bien.",
    [
        "Lista con número, cliente, DNI, capital, fecha de cancelación, cómo pagó (en término o con atraso) y el scoring actual del cliente.",
        "Botón <b>Captar nuevamente</b> en cada cliente: abre el alta de un préstamo nuevo con el cliente y el monto sugerido por su scoring ya cargados.",
        "Tocar una fila abre la ficha completa del cliente.",
    ],
    [(IMG["cancelados"], "Historial de cancelados, con cómo pagó cada cliente y su scoring.")])

story += pantalla(15, "Historial del cliente", "Menú › Historial del cliente",
    "La ficha completa de un cliente en una sola pantalla: se escribe el DNI y se ve todo lo que hay de esa persona.",
    [
        "<b>Datos:</b> DNI, teléfono, email, domicilio, situación laboral e ingreso mensual, con su scoring.",
        "<b>Legajo:</b> qué está completo (documentación, referencias, análisis del BCRA, antecedentes comerciales).",
        "<b>Scoring del cliente</b> con el detalle de cada componente y el monto sugerido para un próximo préstamo.",
        "<b>Préstamos</b> con su avance, su saldo y su estado, y los pagos realizados.",
        "<b>Historial de pagos en PDF</b> para entregar al cliente.",
        "Se escribe el DNI, o se toca uno de los DNI de ejemplo, y la ficha aparece completa.",
    ],
    [(IMG["historial"], "Historial del cliente: datos, legajo, scoring y préstamos en una sola pantalla.")])

story += pantalla(16, "Historial de documentos", "Menú › Historial de documentos",
    "Todo lo que se generó en la plataforma: contratos, pagarés, recibos, refinanciaciones y las solicitudes y legajos de cada cliente.",
    [
        "Lista con fecha, tipo de documento, cliente, DNI y detalle (por ejemplo, el número de préstamo o de recibo).",
        "Filtro por tipo de documento: contrato de mutuo, pagaré sin protesto, recibo de pago y otros.",
        "Se alimenta sola: cada contrato, pagaré, legajo y recibo que se emite queda registrado acá.",
        "Tocar una fila abre la ficha del cliente al que pertenece el documento.",
    ],
    [(IMG["documentos"], "Historial de documentos: contratos, pagarés y recibos, ordenados por fecha.")])

story += pantalla(17, "Tablero y reportes", "Menú › Tablero y reportes",
    "Un resumen de cómo está la cartera, para mirar de un vistazo.",
    [
        "<b>Indicadores:</b> cartera activa (monto y cantidad de préstamos), mora (porcentaje, cantidad y monto), clientes y préstamos cancelados listos para captar de nuevo.",
        "<b>Cobrado por mes</b> en un gráfico de barras.",
        "<b>Préstamos en mora</b> con los días de atraso, las cuotas pagas y el saldo; al tocar uno se abre la ficha del cliente.",
    ],
    [(IMG["tablero"], "Tablero: cartera activa, mora, cobrado por mes y préstamos en mora.")])

# ───────────────────────── Parte 5 ─────────────────────────
story.append(CondPageBreak(175 * mm))
story += heading("Parte 5 · Administración")
story += pantalla(18, "Usuarios y permisos", "Menú › Usuarios y permisos (superadministrador)",
    "Quién tiene acceso a la plataforma y qué puede hacer cada persona. Solo el superadministrador ve esta pantalla.",
    [
        "Datos de la empresa y del usuario principal.",
        "<b>Invitar usuarios</b> con su email y su rol.",
        "Lista de usuarios con su rol, su estado (activo o inactivo) y desde cuándo están; se cambia el rol y se activa o desactiva la cuenta.",
        "<b>Roles:</b> superadministrador (hace todo y gestiona usuarios), administrador (trabaja con legajos, contratos y Central de deudores, ve las tasas y puede borrar documentos), operador (crea y consulta legajos, contratos y Central de deudores, sin borrar) y solo lectura (consulta).",
        "Los permisos se aplican en cada pantalla y en cada operación.",
    ],
    [(IMG["usuarios"], "Usuarios y permisos: invitaciones, roles y estado de cada usuario. Usuarios de ejemplo.")])

story += pantalla(19, "Configuración", "Menú › Configuración (superadministrador)",
    "Permite personalizar la plataforma con la identidad de Credimarket, sin tocar código. Los cambios se ven al instante.",
    [
        "<b>Colores:</b> paletas predefinidas o un color propio, que se aplica al menú, a los títulos, botones y encabezados de toda la plataforma.",
        "<b>Menú lateral:</b> a la izquierda, a la derecha o arriba.",
        "<b>Logo:</b> subir otro logo para el menú y el ingreso (los documentos siguen con el logo original de la marca).",
        "<b>Pantalla de ingreso:</b> elegir la imagen (o subir hasta tres propias) y el estilo, con vista en grande de cada uno.",
        "<b>Asistente de IA:</b> elegir con qué proveedor y cuenta responde el chat (ver la pantalla siguiente).",
        "<b>Datos de ejemplo de la demo:</b> botón para volver a los datos originales.",
        "Botón para <b>restaurar la configuración original</b>.",
    ],
    [(IMG["config"], "Configuración: colores, posición del menú, logo, imagen y estilo de la pantalla de ingreso.")])

story += pantalla(20, "Asistente de IA", "Pestaña «Asistente IA» · en todas las pantallas",
    "Un chat lateral, disponible en todas las pantallas, para consultar dudas, redactar mensajes o hacer cálculos sin salir de la plataforma. Cada empresa lo conecta a la inteligencia artificial que prefiera.",
    [
        "Se abre desde la pestaña del borde de la pantalla y se despliega como un panel; se cierra con Escape.",
        "Sugerencias para empezar (cómo armar una cotización, redactar un recordatorio por WhatsApp, explicar el CFTEA, armar un checklist de legajo).",
        "<b>Se conecta a la cuenta que se quiera</b> desde Configuración: Claude (Anthropic), ChatGPT (OpenAI), Gemini (Google) u otra IA compatible con OpenAI, con la clave, el modelo y un botón para <b>probar la conexión</b>.",
        "La clave se guarda solo en el navegador de quien la carga y se usa únicamente para cada consulta; no se almacena en el servidor.",
        "Sin conexión funciona en modo demostración, con respuestas de ejemplo.",
        "Sabe en qué pantalla está el usuario, para responder con ese contexto.",
    ],
    [(IMG["asistente"], "Asistente de IA: panel lateral con sugerencias y estado de la conexión.")])

# ───────────────────────── Funcionalidades ─────────────────────────
story.append(CondPageBreak(150 * mm))
story += heading("Funcionalidades que atraviesan la plataforma")
for t_, d_ in [
    ("Un recorrido conectado", "La solicitud, el cliente, el legajo, el contrato, el préstamo, los pagos y los recibos están relacionados: lo que se carga en una pantalla aparece en las demás, sin volver a escribirlo."),
    ("Un solo cálculo para todo", "El Cotizador, los Contratos, los Mensajes y los préstamos de la cartera usan las mismas tasas por perfil y plazo, así la cuota que ve el cliente es la que figura en el contrato y en la agenda de cobranzas."),
    ("Documentos con la marca", "Contratos, pagarés, legajos y recibos salen con el logo y los datos de Credimarket, en Word, PDF o Excel según el documento."),
    ("Avisos por WhatsApp", "Mensaje de propuesta al cliente y recordatorios de cuota, ya armados con los datos, para enviar con un botón."),
    ("Scoring propio", "Puntaje de 0 a 1000 con tres componentes y un monto sugerido, para decidir con el mismo criterio en todos los casos."),
    ("Celular, tablet y computadora", "Las pantallas se adaptan al tamaño: el menú se pliega, las tablas pasan a tarjetas y los formularios se ordenan en una columna."),
]:
    story.append(check(t_, d_))

# ───────────────────────── Estado actual ─────────────────────────
story.append(CondPageBreak(90 * mm))
story += heading("Estado actual")
story.append(status_line("<b>Todas las pantallas descriptas están programadas y funcionando en modo de demostración</b>, con datos de ejemplo y el recorrido completo conectado, de la solicitud al cobro."))
story.append(status_line("Lo que se carga durante la demo se guarda en el navegador, para poder mostrar el recorrido sin base de datos. Hay un botón para volver a los datos de ejemplo."))
story.append(status_line("La consulta a la Central de deudores se hace con los datos oficiales del BCRA; el scoring y la cartera de ejemplo usan datos de prueba."))
story.append(status_line("Los datos de la empresa ya están cargados (razón social, CUIT, domicilio y WhatsApp oficial). Quedan por completar el DNI del administrador, el email de atención y el alias o CBU de cobro."))
story.append(Spacer(1, 6))

# ───────────────────────── Próximos pasos ─────────────────────────
story.append(CondPageBreak(70 * mm))
story += heading("Próximos pasos")
story.append(Paragraph("Lo que sigue para pasar de la demostración a la operación real. Los puntos se pueden priorizar y contratar por separado, y los valores se definen aparte, una vez acordado el alcance.", body))
story.append(Spacer(1, 7))
for label, text in [
    ("Base de datos y usuarios reales", "guardar clientes, solicitudes, contratos, préstamos y pagos de forma permanente, con el ingreso de cada persona y sus roles."),
    ("Datos reales de la empresa", "completar el DNI del administrador, el email de atención y el alias o CBU de cobro que figuran en los contratos y mensajes."),
    ("Carga de la cartera actual", "pasar a la plataforma los clientes y préstamos que hoy se llevan por otro medio, con el cotejo de saldos."),
    ("Scoring con fuentes reales", "conectar los antecedentes comerciales a la fuente que defina Credimarket y ajustar los puntajes con su criterio."),
    ("Avisos automáticos", "enviar los recordatorios de cuota desde la plataforma, sin abrir WhatsApp a mano."),
    ("Publicación", "poner la plataforma y el formulario público en el dominio de Credimarket."),
]:
    story.append(bullet(label, text))
    story.append(Spacer(1, 3.5))

doc = BaseDocTemplate(OUT, pagesize=A4, leftMargin=M, rightMargin=M, topMargin=14 * mm, bottomMargin=22 * mm,
                      title="Credimarket Financiero — Resumen del sistema", author="Ezequiel Dehnike")
doc.addPageTemplates([PageTemplate(id="p", frames=[Frame(M, 22 * mm, CONTENT_W, H - 36 * mm, leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)], onPage=footer)])
doc.build(story)
print("ok", OUT, round(os.path.getsize(OUT) / 1024 / 1024, 2), "MB")

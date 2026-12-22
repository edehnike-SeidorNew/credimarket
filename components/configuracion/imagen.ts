/** Achica una imagen en el navegador antes de subirla: se guarda como data URL y tiene que ser liviana. */
export async function achicarImagen(
  archivo: File,
  opciones: { maxAncho: number; maxAlto: number; formato: "png" | "jpeg"; limite: number },
): Promise<string> {
  if (!/^image\/(png|jpeg|webp)$/.test(archivo.type)) throw new Error("Elegí una imagen PNG, JPG o WebP.");
  const url = URL.createObjectURL(archivo);
  try {
    const imagen = await new Promise<HTMLImageElement>((resolver, rechazar) => {
      const i = new Image();
      i.onload = () => resolver(i);
      i.onerror = () => rechazar(new Error("No se pudo leer la imagen."));
      i.src = url;
    });
    const escala = Math.min(1, opciones.maxAncho / imagen.naturalWidth, opciones.maxAlto / imagen.naturalHeight);
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.max(1, Math.round(imagen.naturalWidth * escala));
    lienzo.height = Math.max(1, Math.round(imagen.naturalHeight * escala));
    const contexto = lienzo.getContext("2d");
    if (!contexto) throw new Error("No se pudo procesar la imagen.");
    if (opciones.formato === "jpeg") {
      contexto.fillStyle = "#ffffff";
      contexto.fillRect(0, 0, lienzo.width, lienzo.height);
    }
    contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
    // Baja la calidad hasta que entre en el límite.
    for (let calidad = 0.9; calidad >= 0.4; calidad -= 0.1) {
      const datos = lienzo.toDataURL(opciones.formato === "png" ? "image/png" : "image/jpeg", calidad);
      if (datos.length <= opciones.limite) return datos;
      if (opciones.formato === "png") break;
    }
    throw new Error("La imagen es demasiado pesada. Probá con una más chica.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

import { redirect } from "next/navigation";

/** Enlace anterior: el formulario ahora está todo en /solicitar. */
export default function FormularioPage() {
  redirect("/solicitar");
}

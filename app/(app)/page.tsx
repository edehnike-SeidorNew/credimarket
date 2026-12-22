import { redirect } from "next/navigation";

export default function HomePage() {
  // Al ingresar se ve primero la bandeja de solicitudes, para tener a mano las pendientes.
  redirect("/solicitudes");
}

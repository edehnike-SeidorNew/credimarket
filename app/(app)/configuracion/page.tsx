import { requirePageAccess } from "@/lib/auth/guards";
import { ConfiguracionPanel } from "@/components/configuracion/ConfiguracionPanel";

export default async function ConfiguracionPage() {
  // Solo el superadministrador, igual que Usuarios y permisos.
  await requirePageAccess("usuarios:gestionar");
  return <ConfiguracionPanel />;
}

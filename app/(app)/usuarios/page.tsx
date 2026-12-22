import { requirePageAccess } from "@/lib/auth/guards";
import { isRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { UsuariosPanel } from "@/components/usuarios/UsuariosPanel";
import type { EmpresaInfo, InvitacionPendiente, Miembro } from "@/lib/usuarios/tipos";

export default async function UsuariosPage() {
  // Solo el superadministrador: se verifica acá (el layout no se vuelve a ejecutar al navegar) y la
  // base de datos lo vuelve a exigir con RLS (profiles e invitations solo se leen siendo el principal).
  const session = await requirePageAccess("usuarios:gestionar");

  if (session.mock) {
    // Modo demo: datos de ejemplo para mostrar la pantalla. Los cambios se hacen en memoria y no se guardan.
    const principal: Miembro = { id: session.userId, email: session.email, nombre: "Superadministrador", rol: "admin", activo: true, desde: "2026-01-12T12:00:00Z" };
    const miembrosDemo: Miembro[] = [
      principal,
      { id: "demo-1", email: "martina.rojas@ejemplo.com", nombre: "Martina Rojas", rol: "admin", activo: true, desde: "2026-02-03T12:00:00Z" },
      { id: "demo-2", email: "tomas.aguirre@ejemplo.com", nombre: "Tomás Aguirre", rol: "operador", activo: true, desde: "2026-03-18T12:00:00Z" },
      { id: "demo-3", email: "julieta.benitez@ejemplo.com", nombre: "Julieta Benítez", rol: "operador", activo: true, desde: "2026-05-07T12:00:00Z" },
      { id: "demo-4", email: "hernan.costa@ejemplo.com", nombre: "Hernán Costa", rol: "lectura", activo: true, desde: "2026-07-22T12:00:00Z" },
      { id: "demo-5", email: "paula.vera@ejemplo.com", nombre: "Paula Vera", rol: "operador", activo: false, desde: "2026-04-09T12:00:00Z" },
    ];
    const invitacionesDemo: InvitacionPendiente[] = [
      { id: "demo-inv-1", email: "nuevo.operador@ejemplo.com", rol: "operador", creada: "2026-12-15T12:00:00Z" },
      { id: "demo-inv-2", email: "auditoria@ejemplo.com", rol: "lectura", creada: "2026-12-18T12:00:00Z" },
    ];
    return (
      <UsuariosPanel
        demo
        empresa={{ nombre: "Credimarket Financiero", principalId: principal.id }}
        miembros={miembrosDemo}
        invitaciones={invitacionesDemo}
        yoId={session.userId}
        errorCarga={null}
      />
    );
  }

  const supabase = await createClient();
  const [tenantRes, miembrosRes, invitacionesRes] = await Promise.all([
    supabase.from("tenants").select("name, owner_id").eq("id", session.tenant.id).maybeSingle(),
    supabase
      .from("profiles")
      .select("id, email, full_name, role, active, created_at")
      .eq("tenant_id", session.tenant.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("invitations")
      .select("id, email, role, created_at")
      .is("accepted_at", null)
      .order("created_at", { ascending: false }),
  ]);

  const error = tenantRes.error ?? miembrosRes.error ?? invitacionesRes.error;
  if (error) console.error("[usuarios] No se pudieron leer los datos:", error.message);

  const empresa: EmpresaInfo = {
    nombre: tenantRes.data?.name ?? session.tenant.name,
    principalId: tenantRes.data?.owner_id ?? null,
  };
  const miembros: Miembro[] = (miembrosRes.data ?? [])
    .filter((m) => isRole(m.role))
    .map((m) => ({
      id: m.id,
      email: m.email,
      nombre: m.full_name,
      rol: m.role as Miembro["rol"],
      activo: m.active,
      desde: m.created_at,
    }));
  const invitaciones: InvitacionPendiente[] = (invitacionesRes.data ?? [])
    .filter((i) => isRole(i.role))
    .map((i) => ({ id: i.id, email: i.email, rol: i.role as InvitacionPendiente["rol"], creada: i.created_at }));

  return (
    <UsuariosPanel
      empresa={empresa}
      miembros={miembros}
      invitaciones={invitaciones}
      yoId={session.userId}
      errorCarga={error ? "No se pudieron cargar todos los datos. Recargá la página." : null}
    />
  );
}

import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/session";
import { isMockMode } from "@/lib/supabase/env";
import { LoginForm } from "@/components/auth/LoginForm";
import { LoginPantalla } from "@/components/auth/LoginDiseno";

const ERROR_MESSAGES: Record<string, string> = {
  auth: "No se pudo completar el inicio de sesión. Probá de nuevo.",
  oauth: "No se pudo iniciar sesión con Google. Probá de nuevo.",
  recuperar: "El enlace para cambiar la contraseña venció o ya se usó. Pedí uno nuevo con \"¿Olvidaste tu contraseña?\".",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const session = await getServerSession();
  if (session) {
    redirect("/");
  }

  return (
    <LoginPantalla
      formulario={
        <>
          {isMockMode() && (
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Versión de demostración: ingresá con cualquier email y contraseña. Los datos son de ejemplo y no se guardan.
            </div>
          )}
          <LoginForm initialError={(error && ERROR_MESSAGES[error]) || null} />
        </>
      }
    />
  );
}

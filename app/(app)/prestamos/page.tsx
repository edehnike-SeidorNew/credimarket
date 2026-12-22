import { Suspense } from "react";
import { PrestamosPanel } from "@/components/demo/PrestamosPanel";

export default function PrestamosPage() {
  return (
    <Suspense fallback={null}>
      <PrestamosPanel />
    </Suspense>
  );
}

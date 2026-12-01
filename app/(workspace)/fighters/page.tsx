import type { Metadata } from "next";
import { Suspense } from "react";
import { FightersPage } from "@/components/fighters/FightersPage";

export const metadata: Metadata = {
  title: "Combattants · HEXAGONE MMA Social Studio",
};

export default function Page() {
  return (
    // `?id=` est lu côté client : l'enveloppe statique reste instantanée.
    <Suspense fallback={<div className="h-96" aria-busy="true" />}>
      <FightersPage />
    </Suspense>
  );
}

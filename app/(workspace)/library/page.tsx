import type { Metadata } from "next";
import { Suspense } from "react";
import { LibraryPage } from "@/components/library/LibraryPage";

export const metadata: Metadata = {
  title: "Bibliothèque · HEXAGONE MMA Social Studio",
};

export default function Page() {
  return (
    // `?id=` et `?import=` sont lus côté client : l'enveloppe statique reste instantanée.
    <Suspense fallback={<div className="h-96" aria-busy="true" />}>
      <LibraryPage />
    </Suspense>
  );
}

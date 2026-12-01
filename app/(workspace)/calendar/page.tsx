import type { Metadata } from "next";
import { Suspense } from "react";
import { CalendarPage } from "@/components/calendar/CalendarPage";

export const metadata: Metadata = { title: "Calendrier · HEXAGONE MMA Social Studio" };

export default function Page() {
  return (
    // Paramètres d'URL lus côté client : l'enveloppe statique reste instantanée.
    <Suspense fallback={<div className="h-96" aria-busy="true" />}>
      <CalendarPage />
    </Suspense>
  );
}

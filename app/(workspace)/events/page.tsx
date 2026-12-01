import type { Metadata } from "next";
import { Suspense } from "react";
import { EventsPage } from "@/components/events/EventsPage";

export const metadata: Metadata = {
  title: "Événements · HEXAGONE MMA Social Studio",
};

export default function Page() {
  return (
    // `?id=` est lu côté client : l'enveloppe statique reste instantanée.
    <Suspense fallback={<div className="h-96" aria-busy="true" />}>
      <EventsPage />
    </Suspense>
  );
}

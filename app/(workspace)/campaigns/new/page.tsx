import type { Metadata } from "next";
import { Suspense } from "react";
import { NewCampaignPage } from "@/components/campaign/NewCampaignPage";

export const metadata: Metadata = { title: "Nouvelle campagne · HEXAGONE MMA Social Studio" };

export default function Page() {
  return (
    // `?source=` est lu côté client : l'enveloppe statique reste instantanée.
    <Suspense fallback={<div className="h-96" aria-busy="true" />}>
      <NewCampaignPage />
    </Suspense>
  );
}

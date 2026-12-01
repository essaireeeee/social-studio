import type { Metadata } from "next";
import { Suspense } from "react";
import { CampaignPage } from "@/components/campaign/CampaignPage";

export const metadata: Metadata = { title: "Campagne · HEXAGONE MMA Social Studio" };

export default function Page() {
  return (
    // `?id=` est lu côté client : la campagne vit dans IndexedDB, la page reste statique.
    <Suspense fallback={<div className="h-96" aria-busy="true" />}>
      <CampaignPage />
    </Suspense>
  );
}

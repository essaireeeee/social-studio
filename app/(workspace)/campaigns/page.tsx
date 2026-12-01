import type { Metadata } from "next";
import { CampaignsPage } from "@/components/campaign/CampaignsPage";

export const metadata: Metadata = { title: "Campagnes · HEXAGONE MMA Social Studio" };

export default function Page() {
  return <CampaignsPage />;
}

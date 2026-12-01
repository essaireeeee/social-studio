import type { Metadata } from "next";
import { CalendarSettingsPage } from "@/components/calendar/CalendarSettingsPage";

export const metadata: Metadata = { title: "Réglages du calendrier · HEXAGONE MMA Social Studio" };

export default function Page() {
  return <CalendarSettingsPage />;
}

import type { Metadata } from "next";
import { CalendarPage } from "@/components/calendar/CalendarPage";

export const metadata: Metadata = { title: "Calendrier · HEXAGONE MMA Social Studio" };

export default function Page() {
  return <CalendarPage />;
}

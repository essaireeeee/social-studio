import type { Metadata } from "next";
import { IdeasPage } from "@/components/ideas/IdeasPage";

export const metadata: Metadata = {
  title: "Idées · HEXAGONE MMA Social Studio",
};

export default function Page() {
  return <IdeasPage />;
}

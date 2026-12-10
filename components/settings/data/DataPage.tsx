import { SettingsScreen } from "../SettingsScreen";
import { DemoPanel } from "./DemoPanel";
import { ExportPanel } from "./ExportPanel";
import { ImportJsonPanel } from "./ImportJsonPanel";
import { ResetPanel } from "./ResetPanel";
import { RestorePanel } from "./RestorePanel";

/** Paramètres > Gestion des données (section 16.3). */
export function DataPage() {
  return (
    <SettingsScreen
      title="Gestion des données"
      description="Les données vivent dans ce navigateur, avec une copie automatique dans data/hexagone-studio.json. Aucune clé API n'est jamais exportée."
    >
      <ExportPanel />
      <ImportJsonPanel />
      <RestorePanel />
      <DemoPanel />
      <ResetPanel />
    </SettingsScreen>
  );
}

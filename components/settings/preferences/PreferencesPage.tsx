"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useRepository } from "@/hooks/useRepository";
import type { Settings } from "@/types/domain";
import { toast } from "@/stores/toast.store";
import { preferencesErrors } from "@/lib/settings/preferences";
import { AppearanceGroup } from "./AppearanceGroup";
import { IphoneGroup } from "./IphoneGroup";
import { PreferencesForm } from "./PreferencesForm";
import { SettingsScreen } from "../SettingsScreen";

/** Paramètres > Préférences (section 16.3). */
export function PreferencesPage() {
  const repository = useRepository();
  const stored = useLiveQuery(() => repository?.getSettings(), [repository]);
  return (
    <SettingsScreen
      title="Préférences"
      description="Apparence de l'application, réglages du Studio et de l'aperçu. Seule l'apparence reste propre à cet appareil ; le reste est inclus dans les sauvegardes."
    >
      <AppearanceGroup />
      {stored ? (
        <Editor key={stored.accountName + stored.igTruncation} stored={stored} />
      ) : (
        <Skeleton className="h-64 rounded-lg" aria-busy="true" />
      )}
      <IphoneGroup />
    </SettingsScreen>
  );
}

function Editor({ stored }: { stored: Settings }) {
  const repository = useRepository();
  const [values, setValues] = useState<Settings>(stored);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!repository) return;
    const found = preferencesErrors(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    try {
      // Le mode et le moteur ont pu changer ailleurs entre-temps : ils sont relus.
      const current = await repository.getSettings();
      await repository.saveSettings({
        ...values,
        lastMode: current.lastMode,
        aiProvider: current.aiProvider,
        activeUserId: current.activeUserId,
      });
      toast("Préférences enregistrées", "success");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="flex flex-col gap-6"
      aria-label="Préférences"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <PreferencesForm
        values={values}
        errors={errors}
        onChange={(patch) => setValues((v) => ({ ...v, ...patch }))}
      />
      <Button type="submit" loading={busy} className="self-start">
        Enregistrer les préférences
      </Button>
    </form>
  );
}

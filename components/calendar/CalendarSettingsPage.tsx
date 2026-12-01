"use client";

import { LargeTitle } from "@/components/layout/ScreenTitle";
import { Button } from "@/components/ui/button";
import { FormGroup } from "@/components/ui/form-group";
import { Picker } from "@/components/ui/picker";
import { Skeleton } from "@/components/ui/skeleton";
import { Stepper } from "@/components/ui/stepper";
import { useCalendarData } from "@/hooks/useCalendarData";
import { useRepository } from "@/hooks/useRepository";
import { downloadIcs } from "@/lib/calendar/export";
import { DEFAULT_TIME_ZONE } from "@/lib/calendar/time";
import { toast } from "@/stores/toast.store";
import { CalendarPrefsSchema, type CalendarPrefs } from "@/types/domain";
import { CampaignPrefsGroup } from "./CampaignPrefsGroup";
import { NotificationsGroup } from "./NotificationsGroup";

const COMMON_ZONES = [
  "Europe/Paris",
  "Europe/Brussels",
  "Europe/Zurich",
  "Europe/Luxembourg",
  "Europe/London",
  "America/Montreal",
  "America/Guadeloupe",
  "America/Martinique",
  "America/Cayenne",
  "Indian/Reunion",
  "Indian/Mayotte",
  "Pacific/Noumea",
  "Pacific/Tahiti",
  "UTC",
];

/** Réglages du calendrier : fuseau, plage horaire, surcharge, notifications, export. */
export function CalendarSettingsPage() {
  const data = useCalendarData();
  const repository = useRepository();

  const save = async (patch: Partial<CalendarPrefs>) => {
    if (!repository) return;
    const current = await repository.getSettings();
    const parsed = CalendarPrefsSchema.safeParse({ ...current.calendar, ...patch });
    if (!parsed.success)
      return toast(parsed.error.issues[0]?.message ?? "Réglage invalide.", "danger");
    await repository.saveSettings({ ...current, calendar: parsed.data });
  };

  const exportAll = async () => {
    if (!data) return;
    const error = await downloadIcs(
      data.stored,
      data.reminders,
      data.timeZone,
      "calendrier hexagone",
    );
    toast(error ?? "Calendrier exporté (.ics).", error ? "danger" : "success");
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 pt-3 pb-10 sm:px-6">
      <header className="flex flex-col gap-1">
        <LargeTitle>Réglages du calendrier</LargeTitle>
        <p className="text-subheadline text-muted-foreground">
          Enregistrés dès qu&apos;ils changent et inclus dans les sauvegardes.
        </p>
      </header>
      {!data ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : (
        <>
          <FormGroup
            title="Affichage"
            footer="Les dates restent stockées en temps universel (UTC) : changer de fuseau ne déplace aucun post."
          >
            <label className="flex items-center justify-between gap-3 text-body">
              Fuseau horaire
              <Picker
                value={data.prefs.timeZone}
                onChange={(e) => void save({ timeZone: e.target.value })}
                className="w-56"
              >
                {[...new Set([data.prefs.timeZone, ...COMMON_ZONES])].map((zone) => (
                  <option key={zone} value={zone}>
                    {zone === DEFAULT_TIME_ZONE ? "Europe/Paris (par défaut)" : zone}
                  </option>
                ))}
              </Picker>
            </label>
            <div className="flex items-center justify-between gap-3 text-body">
              <span>Début de journée (Semaine, Jour)</span>
              <Stepper
                label="Début de journée, en heures"
                value={data.prefs.dayStartHour}
                min={0}
                max={data.prefs.dayEndHour - 1}
                onChange={(dayStartHour) => void save({ dayStartHour })}
              />
            </div>
            <div className="flex items-center justify-between gap-3 text-body">
              <span>Fin de journée</span>
              <Stepper
                label="Fin de journée, en heures"
                value={data.prefs.dayEndHour}
                min={data.prefs.dayStartHour + 1}
                max={24}
                onChange={(dayEndHour) => void save({ dayEndHour })}
              />
            </div>
          </FormGroup>
          <FormGroup
            title="Surcharge"
            footer="Un badge signale un jour qui dépasse ce nombre de posts sur une même plateforme."
          >
            <div className="flex items-center justify-between gap-3 text-body">
              <span>Posts par jour et par plateforme</span>
              <Stepper
                label="Nombre maximum de posts par jour et par plateforme"
                value={data.prefs.maxPostsPerDay}
                min={1}
                max={20}
                onChange={(maxPostsPerDay) => void save({ maxPostsPerDay })}
              />
            </div>
          </FormGroup>
          <CampaignPrefsGroup prefs={data.prefs} onSave={(patch) => void save(patch)} />
          <NotificationsGroup
            enabled={data.prefs.systemNotifications}
            onChange={(systemNotifications) => void save({ systemNotifications })}
          />
          <FormGroup
            title="Export"
            footer="Le moyen le plus fiable d'être prévenu sur téléphone : importez le fichier dans son calendrier. Chaque rappel y devient une alarme."
          >
            <Button
              variant="secondary"
              className="self-start"
              onClick={() => void exportAll()}
              disabled={data.stored.length === 0}
            >
              Exporter tout le calendrier (.ics)
            </Button>
          </FormGroup>
        </>
      )}
    </div>
  );
}

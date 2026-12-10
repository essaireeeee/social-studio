"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DateField } from "@/components/ui/date-field";
import { Input } from "@/components/ui/input";
import { useRepository } from "@/hooks/useRepository";
import { dayOf, todayKey } from "@/lib/calendar/time";
import { formatDate } from "@/lib/format";
import {
  deleteEngagement,
  emptyEngagementForm,
  engagementFormErrors,
  engagementFromForm,
  engagementOf,
  saveEngagement,
  type EngagementForm,
} from "@/lib/engagement/actions";
import { METRIC_LABELS, METRICS } from "@/lib/engagement/stats";
import { toast } from "@/stores/toast.store";
import type { Wording } from "@/types/domain";

const NUMBER = new Intl.NumberFormat("fr-FR");

/**
 * Statistiques d'un post publié (section 9.3) : saisies par le CM, jamais récupérées en
 * ligne. Elles n'entrent dans les suggestions qu'à partir de 8 posts mesurés par catégorie.
 */
export function EngagementSheet({
  wording,
  timeZone,
  onClose,
}: {
  wording: Wording;
  timeZone: string;
  onClose: () => void;
}) {
  const repository = useRepository();
  const records = useLiveQuery(
    async () => (repository ? engagementOf(repository, wording.id) : []),
    [repository, wording.id],
  );
  const [form, setForm] = useState<EngagementForm>(() =>
    emptyEngagementForm(todayKey(new Date(), timeZone)),
  );
  const [errors, setErrors] = useState<ReturnType<typeof engagementFormErrors>>({});
  const dateId = useId();
  const [busy, setBusy] = useState(false);
  const set = (key: keyof EngagementForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async () => {
    const found = engagementFormErrors(form);
    setErrors(found);
    if (Object.keys(found).length || !repository) return;
    setBusy(true);
    try {
      await saveEngagement(
        repository,
        engagementFromForm(form, { id: crypto.randomUUID(), wordingId: wording.id, timeZone }),
      );
      toast("Relevé enregistré", "success");
      setForm(emptyEngagementForm(form.day));
    } finally {
      setBusy(false);
    }
  };

  const sorted = [...(records ?? [])].sort((a, b) => (a.recordedAt < b.recordedAt ? 1 : -1));

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogTitle>Statistiques du post</DialogTitle>
        <DialogDescription>
          Relevez les chiffres dans l&apos;application du réseau. Rien n&apos;est récupéré
          automatiquement.
        </DialogDescription>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {METRICS.map((metric) => (
            <label key={metric} className="flex flex-col gap-1 text-footnote text-muted-foreground">
              {METRIC_LABELS[metric]}
              <Input
                inputMode="numeric"
                value={form[metric]}
                onChange={set(metric)}
                aria-invalid={Boolean(errors[metric])}
              />
              {errors[metric] ? <span className="text-danger">{errors[metric]}</span> : null}
            </label>
          ))}
          <div className="flex flex-col gap-1 text-footnote text-muted-foreground">
            <label htmlFor={dateId}>Date du relevé</label>
            <DateField id={dateId} value={form.day} onChange={set("day")} />
            {errors.day ? <span className="text-danger">{errors.day}</span> : null}
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Fermer
          </Button>
          <Button loading={busy} onClick={() => void submit()}>
            Enregistrer le relevé
          </Button>
        </div>
        {sorted.length ? (
          <section aria-label="Relevés enregistrés" className="flex flex-col gap-2">
            <h3 className="text-footnote font-semibold text-muted-foreground uppercase">
              Relevés enregistrés
            </h3>
            <ul className="flex flex-col divide-y divide-separator rounded-lg bg-fill/50">
              {sorted.map((r) => (
                <li key={r.id} className="flex items-center gap-2 px-3 py-2 text-footnote">
                  <span className="min-w-0 flex-1">
                    <strong>{formatDate(dayOf(r.recordedAt, timeZone))}</strong>
                    {r.origin === "csv" ? " · import" : ""} ·{" "}
                    {METRICS.filter((m) => r[m] !== undefined)
                      .map((m) => `${NUMBER.format(r[m]!)} ${METRIC_LABELS[m].toLowerCase()}`)
                      .join(", ")}
                  </span>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Supprimer ce relevé"
                    onClick={() => {
                      if (!repository) return;
                      void deleteEngagement(repository, r.id).then(() =>
                        toast("Relevé supprimé", "success", {
                          label: "Annuler",
                          onClick: () => void saveEngagement(repository, r),
                        }),
                      );
                    }}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

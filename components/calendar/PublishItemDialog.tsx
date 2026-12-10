"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DateField } from "@/components/ui/date-field";
import { Input } from "@/components/ui/input";
import { TimeField } from "@/components/ui/picker";
import { isDayKey, isTime, toUtcIso, zonedParts } from "@/lib/calendar/time";

/**
 * « Marquer comme publié » (section 7.4) : le CM déclare l'heure réelle et le lien
 * facultatif. La publication entre dans la bibliothèque après cette confirmation.
 */
export function PublishItemDialog({
  timeZone,
  onConfirm,
  onClose,
}: {
  timeZone: string;
  onConfirm: (input: { publishedAt: string; url?: string }) => Promise<void>;
  onClose: () => void;
}) {
  const [initial] = useState(() => zonedParts(new Date().toISOString(), timeZone));
  const [day, setDay] = useState(initial.day);
  const [time, setTime] = useState(initial.time);
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string>();
  const dateId = useId();
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!isDayKey(day) || !isTime(time)) return setError("Date et heure de publication requises.");
    if (url && !/^https?:\/\/\S+$/.test(url))
      return setError("Le lien doit commencer par http:// ou https://.");
    setBusy(true);
    try {
      await onConfirm({ publishedAt: toUtcIso(day, time, timeZone), url: url || undefined });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogTitle>Marquer comme publié ?</DialogTitle>
        <DialogDescription>
          L&apos;application ne publie rien : vous déclarez avoir publié ce post. Il entre dans la
          bibliothèque avec le statut « Publié ».
        </DialogDescription>
        <div className="flex flex-wrap gap-3">
          <div className="flex flex-col gap-1 text-footnote text-muted-foreground">
            <label htmlFor={dateId}>Date réelle</label>
            <DateField id={dateId} value={day} onChange={(e) => setDay(e.target.value)} />
          </div>
          <label className="flex flex-col gap-1 text-footnote text-muted-foreground">
            Heure réelle
            <TimeField value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
        </div>
        <label className="flex flex-col gap-1 text-footnote text-muted-foreground">
          Lien de la publication (facultatif)
          <Input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value.trim())}
            placeholder="https://"
          />
        </label>
        {error ? (
          <p className="text-footnote text-danger" role="alert">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Annuler
          </Button>
          <Button loading={busy} onClick={() => void submit()}>
            Marquer comme publié
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Picker } from "@/components/ui/picker";
import { PLATFORM_LABELS, STATUS_LABELS } from "@/lib/calendar/items";
import { EMPTY_FILTERS, type CalendarFilters } from "@/lib/calendar/views";
import { eventLabelOf } from "@/lib/generation/native/context";
import { PlatformSchema, type HexEvent, type Mode } from "@/types/domain";
import { CalendarItemStatusSchema, type Campaign } from "@/types/v2";

const MODES: { value: Mode; label: string }[] = [
  { value: "live", label: "LIVE SHOW" },
  { value: "daily", label: "DAILY & MEDIA" },
];

function toggle<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

/** Filtres (section 7.2) : plateforme, mode, statut, campagne, événement. */
export function FiltersSheet({
  filters,
  events,
  campaigns,
  onChange,
  onClose,
}: {
  filters: CalendarFilters;
  events: readonly HexEvent[];
  campaigns: readonly Campaign[];
  onChange: (filters: CalendarFilters) => void;
  onClose: () => void;
}) {
  const group = (title: string, children: ReactNode) => (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-footnote text-muted-foreground">{title}</legend>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </fieldset>
  );
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} detents="medium">
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>Filtres</DialogTitle>
        {group(
          "Plateformes",
          PlatformSchema.options.map((p) => (
            <Chip
              key={p}
              selected={filters.platforms.includes(p)}
              onClick={() => onChange({ ...filters, platforms: toggle(filters.platforms, p) })}
            >
              {PLATFORM_LABELS[p]}
            </Chip>
          )),
        )}
        {group(
          "Mode",
          MODES.map((m) => (
            <Chip
              key={m.value}
              selected={filters.modes.includes(m.value)}
              onClick={() => onChange({ ...filters, modes: toggle(filters.modes, m.value) })}
            >
              {m.label}
            </Chip>
          )),
        )}
        {group(
          "Statut",
          CalendarItemStatusSchema.options.map((s) => (
            <Chip
              key={s}
              selected={filters.statuses.includes(s)}
              onClick={() => onChange({ ...filters, statuses: toggle(filters.statuses, s) })}
            >
              {STATUS_LABELS[s]}
            </Chip>
          )),
        )}
        <label className="flex items-center justify-between gap-3 text-body">
          Événement
          <Picker
            value={filters.eventId ?? ""}
            onChange={(e) => onChange({ ...filters, eventId: e.target.value || undefined })}
            className="w-52"
          >
            <option value="">Tous</option>
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {eventLabelOf(e.name, e.number)}
              </option>
            ))}
          </Picker>
        </label>
        <label className="flex items-center justify-between gap-3 text-body">
          Campagne
          <Picker
            value={filters.campaignId ?? ""}
            onChange={(e) => onChange({ ...filters, campaignId: e.target.value || undefined })}
            className="w-52"
            disabled={campaigns.length === 0}
          >
            <option value="">{campaigns.length ? "Toutes" : "Aucune campagne"}</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Picker>
        </label>
        <div className="flex justify-end gap-2">
          {/* Les filtres s'appliquent tout de suite : « Terminé » ferme, rien n'est plein. */}
          <Button variant="ghost" onClick={() => onChange(EMPTY_FILTERS)}>
            Tout effacer
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Terminé
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

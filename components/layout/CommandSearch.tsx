"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { useLiveSession } from "@/hooks/useLiveSession";
import { useRepository } from "@/hooks/useRepository";
import { useSidebar } from "@/hooks/useSidebar";
import {
  EMPTY_FOUND,
  actionCommands,
  filterActions,
  paletteEntries,
  type PaletteEntry,
  type PaletteFound,
} from "@/lib/shell/commands";
import { inputFromEvent } from "@/lib/shell/live-session";
import { navItem } from "@/lib/shell/navigation";
import { useUiStore } from "@/stores/ui.store";
import type { Mode } from "@/types/domain";
import { RecordSheet, type SheetRecord } from "./RecordSheet";

const MIN_QUERY = 2;
const PER_GROUP = 5;
const GROUPS: readonly PaletteEntry["group"][] = [
  "Actions",
  "Wordings",
  "Combattants",
  "Événements",
];

interface CommandSearchProps {
  mode: Mode;
  onModeChange: (mode: Mode) => void;
}

/**
 * Palette `Cmd/Ctrl+K` (section 12.2, sur cmdk depuis la refonte R2) : actions, wordings,
 * combattants, événements. Le tri et le filtre restent ceux de `lib/shell/commands.ts`
 * (`shouldFilter` désactivé) ; cmdk gère le clavier et l'option active.
 */
export function CommandSearch({ mode, onModeChange }: CommandSearchProps) {
  const router = useRouter();
  const repository = useRepository();
  const session = useLiveSession();
  const { collapsed, toggle } = useSidebar();
  const open = useUiStore((state) => state.commandOpen);
  const setOpen = useUiStore((state) => state.setCommandOpen);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<PaletteFound>(EMPTY_FOUND);
  const [sheet, setSheet] = useState<SheetRecord | null>(null);

  useEffect(() => {
    let current = true;
    const term = query.trim();
    if (!repository || term.length < MIN_QUERY) {
      Promise.resolve().then(() => current && setFound(EMPTY_FOUND));
    } else {
      Promise.all([
        repository.wordings.search(term, PER_GROUP),
        repository.fighters.search(term, PER_GROUP),
        repository.events.search(term, PER_GROUP),
      ]).then(([wordings, fighters, events]) => {
        if (current) setFound({ wordings, fighters, events });
      });
    }
    return () => {
      current = false;
    };
  }, [query, repository]);

  const entries = useMemo(
    () =>
      paletteEntries(
        filterActions(
          actionCommands({ mode, hasActiveSession: Boolean(session), sidebarCollapsed: collapsed }),
          query,
        ),
        found,
      ),
    [mode, session, collapsed, query, found],
  );

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  const run = (entry: PaletteEntry) => {
    close();
    if (entry.group !== "Actions") {
      setSheet(entry.record);
      return;
    }
    const ui = useUiStore.getState();
    if (entry.action === "mode-live") onModeChange("live");
    else if (entry.action === "mode-daily") onModeChange("daily");
    else if (entry.action === "session-start" || entry.action === "session-edit")
      ui.setSessionDialogOpen(true);
    else if (entry.action === "session-end") ui.setEndSessionOpen(true);
    else if (entry.action === "sidebar-toggle") toggle();
    else if (entry.action.startsWith("nav:")) {
      const item = navItem(entry.action.slice(4));
      if (item) router.push(item.href);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
        <DialogContent hideClose className="gap-0 p-0" aria-describedby={undefined}>
          <DialogTitle className="sr-only">Rechercher ou lancer une action</DialogTitle>
          <Command
            shouldFilter={false}
            vimBindings={false}
            loop
            label="Rechercher : actions, wordings, combattants, événements"
          >
            <CommandInput
              autoFocus
              placeholder="Rechercher une action, un wording, un combattant, un événement…"
              value={query}
              onValueChange={setQuery}
            >
              <Kbd>Échap</Kbd>
            </CommandInput>
            <CommandList label="Résultats">
              <CommandEmpty>Aucun résultat pour « {query.trim()} ».</CommandEmpty>
              {GROUPS.map((group) => {
                const items = entries.filter((entry) => entry.group === group);
                if (items.length === 0) return null;
                return (
                  <CommandGroup key={group} heading={group}>
                    {items.map((entry) => (
                      <CommandItem key={entry.key} value={entry.key} onSelect={() => run(entry)}>
                        <span className="min-w-0 flex-1 truncate">{entry.label}</span>
                        {entry.hint ? (
                          entry.group === "Actions" ? (
                            <Kbd>{entry.hint}</Kbd>
                          ) : (
                            <CommandShortcut>{entry.hint}</CommandShortcut>
                          )
                        ) : null}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                );
              })}
            </CommandList>
          </Command>
          {query.trim().length < MIN_QUERY ? (
            <p className="border-t border-separator px-3 py-2 text-xs text-muted-foreground">
              Saisissez au moins {MIN_QUERY} caractères pour chercher dans les wordings, les
              combattants et les événements.
            </p>
          ) : null}
        </DialogContent>
      </Dialog>
      <RecordSheet
        item={sheet}
        onClose={() => setSheet(null)}
        onStartSession={
          session === null
            ? (event) => {
                setSheet(null);
                onModeChange("live");
                useUiStore.getState().setSessionDialogOpen(true, inputFromEvent(event));
              }
            : undefined
        }
      />
    </>
  );
}

"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { Rss, Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/directory/ConfirmDialog";
import { LargeTitle } from "@/components/layout/ScreenTitle";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Switch } from "@/components/ui/switch";
import { useRepository } from "@/hooks/useRepository";
import { formatDateTime } from "@/lib/format";
import { refreshNews } from "@/lib/news/actions";
import { toast } from "@/stores/toast.store";
import type { NewsSource } from "@/types/v2";
import { AddNewsSource } from "./AddNewsSource";

/**
 * Paramètres > Sources d'actualité (section 9.4) : flux RSS ou Atom publics. L'application
 * n'en garde que le titre et le lien des articles qui citent un combattant ou un événement.
 */
export function NewsSourcesPage() {
  const repository = useRepository();
  const sources = useLiveQuery(
    async () => (repository ? repository.newsSources.list() : undefined),
    [repository],
  );
  const [deleting, setDeleting] = useState<NewsSource | null>(null);
  const [testing, setTesting] = useState<string | null>(null);

  const test = async (source: NewsSource) => {
    if (!repository) return;
    setTesting(source.id);
    try {
      const report = await refreshNews(repository, {
        now: new Date(),
        force: true,
        only: [source.id],
      });
      if (report.errors.length) toast(`${source.name} : ${report.errors[0]!.message}`, "danger");
      else
        toast(
          `${source.name} : ${report.fetched} article${report.fetched > 1 ? "s" : ""} lu${report.fetched > 1 ? "s" : ""}, ${report.matched} citant la base.`,
          "success",
        );
    } catch (error) {
      toast(error instanceof Error ? error.message : "Test impossible.", "danger");
    } finally {
      setTesting(null);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 pt-3 pb-10 sm:px-6">
      <header className="flex flex-col gap-1">
        <LargeTitle>Sources d&apos;actualité</LargeTitle>
        <p className="text-13 text-muted-foreground">
          Flux RSS ou Atom de médias spécialisés ou d&apos;alertes. Lus à l&apos;ouverture de
          l&apos;onglet Idées, au plus une fois par heure. Seuls le titre et le lien des articles
          qui citent un combattant (nom complet ou surnom) ou un événement sont gardés : les faits
          restent à vérifier dans l&apos;article.
        </p>
      </header>
      {repository ? <AddNewsSource repository={repository} /> : null}
      {!sources ? (
        <div className="h-24 animate-pulse rounded-xl bg-card squircle" aria-busy="true" />
      ) : sources.length === 0 ? (
        <EmptyState
          icon={Rss}
          title="Aucune source"
          description="Ajoutez l'adresse d'un flux RSS ou Atom. Les adresses locales ou privées sont refusées."
        />
      ) : (
        <ul className="flex flex-col gap-2" aria-label="Sources">
          {sources.map((source) => (
            <li
              key={source.id}
              aria-label={source.name}
              className="flex flex-wrap items-center gap-3 rounded-xl bg-card p-3 squircle"
            >
              <span className="flex min-w-0 flex-1 basis-full flex-col gap-0.5 sm:basis-0">
                <span className="text-body font-medium">{source.name}</span>
                <span className="truncate text-footnote text-muted-foreground">{source.url}</span>
                <span
                  className={`text-footnote ${source.lastError ? "text-danger" : "text-muted-foreground"}`}
                >
                  {source.lastError
                    ? `Dernier essai en échec : ${source.lastError}`
                    : source.lastFetchedAt
                      ? `Lu le ${formatDateTime(source.lastFetchedAt)}`
                      : "Jamais lu"}
                </span>
              </span>
              <Button
                size="sm"
                variant="secondary"
                loading={testing === source.id}
                disabled={!source.enabled}
                onClick={() => void test(source)}
              >
                Tester
              </Button>
              <Switch
                checked={source.enabled}
                aria-label={`Activer ${source.name}`}
                onCheckedChange={(enabled) =>
                  repository &&
                  void repository.newsSources.put({
                    ...source,
                    enabled,
                    updatedAt: new Date().toISOString(),
                  })
                }
              />
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Supprimer ${source.name}`}
                onClick={() => setDeleting(source)}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={deleting !== null}
        title={`Supprimer « ${deleting?.name ?? ""} » ?`}
        description="Les articles déjà retenus de cette source sont supprimés aussi."
        confirmLabel="Supprimer"
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          const source = deleting;
          setDeleting(null);
          if (!repository || !source) return;
          void (async () => {
            const items = await repository.newsItems.list();
            for (const item of items.filter((i) => i.sourceId === source.id))
              await repository.newsItems.delete(item.id);
            await repository.newsSources.delete(source.id);
            toast("Source supprimée", "success");
          })();
        }}
      />
    </div>
  );
}

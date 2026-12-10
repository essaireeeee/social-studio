"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { DataRepository } from "@/lib/database/repository";
import { newsSourceErrors } from "@/lib/news/actions";
import { toast } from "@/stores/toast.store";

/** Ajout d'un flux : nom affiché dans les suggestions et adresse http(s). */
export function AddNewsSource({ repository }: { repository: DataRepository }) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [errors, setErrors] = useState<ReturnType<typeof newsSourceErrors>>({});

  const add = async () => {
    const found = newsSourceErrors({ name, url });
    setErrors(found);
    if (Object.keys(found).length) return;
    const now = new Date().toISOString();
    await repository.newsSources.put({
      id: crypto.randomUUID(),
      name: name.trim(),
      url: url.trim(),
      enabled: true,
      createdAt: now,
      updatedAt: now,
    });
    setName("");
    setUrl("");
    toast("Source ajoutée. « Tester » la lit tout de suite.", "success");
  };

  return (
    <form
      aria-label="Ajouter une source"
      className="flex flex-col gap-3 rounded-lg border border-separator bg-surface p-3 sm:flex-row sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        void add();
      }}
    >
      <label className="flex flex-col gap-1 text-footnote text-muted-foreground sm:w-48">
        Nom du média
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="MMA Actu"
          aria-invalid={Boolean(errors.name)}
        />
        {errors.name ? <span className="text-danger">{errors.name}</span> : null}
      </label>
      <label className="flex min-w-0 flex-1 flex-col gap-1 text-footnote text-muted-foreground">
        Adresse du flux
        <Input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://exemple.fr/rss"
          aria-invalid={Boolean(errors.url)}
        />
        {errors.url ? <span className="text-danger">{errors.url}</span> : null}
      </label>
      <Button type="submit">
        <Plus aria-hidden="true" />
        Ajouter
      </Button>
    </form>
  );
}

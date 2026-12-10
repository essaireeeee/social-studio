"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { PenLine, Plus, Trash2, UserCheck } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/directory/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useRepository } from "@/hooks/useRepository";
import { LOCAL_ROLE_NOTICE, ROLE_LABELS, deleteUser, setActiveUser } from "@/lib/users/users";
import { toast } from "@/stores/toast.store";
import type { UserProfile } from "@/types/domain";
import { SettingsScreen, settingsList } from "../SettingsScreen";
import { UserDialog } from "./UserDialog";

/** Paramètres > Utilisateurs (section 16.3) : profils locaux et profil actif. */
export function UsersPage() {
  const repository = useRepository();
  const [editing, setEditing] = useState<UserProfile | "new" | null>(null);
  const [deleting, setDeleting] = useState<UserProfile | null>(null);
  const data = useLiveQuery(async () => {
    if (!repository) return undefined;
    const [users, settings] = await Promise.all([
      repository.users.list(),
      repository.getSettings(),
    ]);
    return {
      users: users.sort((a, b) => a.name.localeCompare(b.name, "fr")),
      activeId: settings.activeUserId,
    };
  }, [repository]);

  const guard = async (fn: () => Promise<void>, message: string) => {
    try {
      await fn();
      toast(message, "success");
    } catch (error) {
      toast(error instanceof Error ? error.message : "Action impossible.", "danger");
    }
  };

  return (
    <SettingsScreen
      title="Utilisateurs"
      description="Le profil actif s'affiche au pied de la barre latérale. Valider l'ADN éditorial et modifier les règles demandent le rôle administrateur."
      aside={
        <Button className="self-start sm:self-auto" onClick={() => setEditing("new")}>
          <Plus aria-hidden="true" />
          Nouveau profil
        </Button>
      }
    >
      <p className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-13 text-warning">
        {LOCAL_ROLE_NOTICE}
      </p>
      {!data ? (
        <Skeleton className="h-24 rounded-lg" aria-busy="true" />
      ) : (
        <ul className={settingsList} aria-label="Profils">
          {data.users.map((user) => {
            const active = user.id === data.activeId;
            return (
              <li
                key={user.id}
                aria-label={user.name}
                className="flex flex-wrap items-center gap-3 p-3"
              >
                <span className="flex min-w-0 flex-1 items-center gap-2 text-13 font-medium">
                  {user.name}
                  <Badge variant={user.role === "admin" ? "success" : "neutral"}>
                    {ROLE_LABELS[user.role]}
                  </Badge>
                  {active ? <Badge>Profil actif</Badge> : null}
                </span>
                {!active && repository ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      void guard(
                        () => setActiveUser(repository, user.id),
                        `${user.name} est le profil actif`,
                      )
                    }
                  >
                    <UserCheck aria-hidden="true" />
                    Activer
                  </Button>
                ) : null}
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Modifier ${user.name}`}
                  onClick={() => setEditing(user)}
                >
                  <PenLine aria-hidden="true" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Supprimer ${user.name}`}
                  disabled={active}
                  onClick={() => setDeleting(user)}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      {editing ? (
        <UserDialog
          user={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
      <ConfirmDialog
        open={deleting !== null}
        title="Supprimer ce profil ?"
        description="Le profil disparaît de la liste. Les données de l'application ne sont pas touchées."
        confirmLabel="Supprimer"
        onConfirm={() =>
          repository &&
          deleting &&
          void guard(() => deleteUser(repository, deleting.id), "Profil supprimé")
        }
        onClose={() => setDeleting(null)}
      />
    </SettingsScreen>
  );
}

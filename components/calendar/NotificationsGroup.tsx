"use client";

import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { FormGroup, SwitchRow } from "@/components/ui/form-group";
import { Switch } from "@/components/ui/switch";

type Permission = NotificationPermission | "unsupported";

const PERMISSION_EVENT = "hex-notification-permission";
function subscribe(onChange: () => void) {
  window.addEventListener(PERMISSION_EVENT, onChange);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.removeEventListener(PERMISSION_EVENT, onChange);
    document.removeEventListener("visibilitychange", onChange);
  };
}
const readPermission = (): Permission =>
  typeof Notification === "undefined" ? "unsupported" : Notification.permission;

/**
 * Notifications (section 7.5) : demande d'autorisation sur un geste explicite, jamais au
 * chargement. Le texte dit honnêtement quand elles fonctionnent.
 */
export function NotificationsGroup({
  enabled,
  onChange,
}: {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
}) {
  const permission = useSyncExternalStore(subscribe, readPermission, () => "default" as Permission);

  const ask = async () => {
    const result = await Notification.requestPermission();
    window.dispatchEvent(new Event(PERMISSION_EVENT));
    if (result === "granted") onChange(true);
  };

  return (
    <FormGroup
      title="Notifications"
      footer={
        <>
          Les notifications fonctionnent tant que l&apos;application est ouverte dans un onglet ou
          installée et active. Pour être sûr d&apos;être prévenu, exportez vers le calendrier de
          votre téléphone. Sur iPhone, les notifications web exigent l&apos;application installée
          sur l&apos;écran d&apos;accueil et servie en HTTPS.
        </>
      }
    >
      <p className="text-subheadline" data-testid="notification-permission">
        {permission === "unsupported"
          ? "Ce navigateur ne propose pas les notifications : les rappels s'affichent en bannière dans l'application."
          : permission === "granted"
            ? "Notifications autorisées par le navigateur."
            : permission === "denied"
              ? "Notifications refusées : modifiez l'autorisation dans les réglages du navigateur."
              : "Notifications pas encore autorisées. Les rappels s'affichent en bannière dans l'application."}
      </p>
      {permission === "default" ? (
        <Button variant="secondary" className="self-start" onClick={() => void ask()}>
          Autoriser les notifications
        </Button>
      ) : null}
      <SwitchRow
        id="system-notifications"
        label="Notification du système en plus de la bannière"
        control={
          <Switch
            checked={enabled && permission === "granted"}
            disabled={permission !== "granted"}
            onCheckedChange={onChange}
            aria-labelledby="system-notifications"
          />
        }
      />
    </FormGroup>
  );
}

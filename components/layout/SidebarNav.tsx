"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Tooltip } from "@/components/ui/tooltip";
import { usePendingReminderCount } from "@/hooks/useCalendarData";
import { useIconSidebar } from "@/hooks/useSidebar";
import { COMING_SOON, NAV_SECTIONS, isActive, type NavItem } from "@/lib/shell/navigation";
import { cn } from "@/lib/utils";
import { useStudioStore } from "@/stores/studio.store";
import { NavIcon } from "./NavIcon";

/** Ligne de menu (`SidebarMenuButton` de shadcn/ui) ; carré de 32 px en colonne d'icônes. */
const itemClass =
  "relative flex h-8 w-full items-center gap-2 rounded-md px-2 text-13 pointer-coarse:h-11 lg:sidebar-collapsed:size-8 lg:sidebar-collapsed:justify-center lg:sidebar-collapsed:px-0";

function Item({
  item,
  active,
  badge,
  iconOnly,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  /** Rappels du calendrier à voir. */
  badge?: number;
  iconOnly: boolean;
  onNavigate?: () => void;
}) {
  const icon = (
    <NavIcon
      name={item.icon}
      className={cn("size-4 shrink-0", active ? "text-foreground" : "text-muted-foreground")}
    />
  );

  if (!item.available) {
    return (
      <span
        className={cn(itemClass, "cursor-not-allowed text-muted-foreground")}
        aria-disabled="true"
        role="link"
        title={COMING_SOON}
      >
        <span className="opacity-50">{icon}</span>
        <span className="truncate opacity-60 lg:sidebar-collapsed:sr-only">{item.label}</span>
        <span className="ml-auto shrink-0 text-caption lg:sidebar-collapsed:sr-only">
          Bientôt<span className="sr-only"> disponible</span>
        </span>
      </span>
    );
  }

  return (
    <Tooltip content={item.label} enabled={iconOnly}>
      <Link
        href={item.href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={cn(
          itemClass,
          active
            ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
            : "text-sidebar-foreground hover:bg-sidebar-accent",
        )}
      >
        {icon}
        <span className="truncate lg:sidebar-collapsed:sr-only">{item.label}</span>
        {badge ? (
          <>
            <span
              className="ml-auto flex h-5 min-w-5 shrink-0 items-center justify-center rounded-sm bg-fill px-1 text-xs font-medium text-label-2 tabular-nums lg:sidebar-collapsed:hidden"
              aria-hidden="true"
            >
              {badge}
            </span>
            <span
              className="absolute top-1 right-1 hidden size-1.5 rounded-full bg-label lg:sidebar-collapsed:block"
              aria-hidden="true"
            />
            <span className="sr-only">
              {" "}
              : {badge} {badge > 1 ? "rappels" : "rappel"} à voir
            </span>
          </>
        ) : null}
      </Link>
    </Tooltip>
  );
}

/**
 * Navigation de la barre latérale : sections repliables, élément actif sur fond neutre.
 * En colonne d'icônes, les titres de section disparaissent, toutes les entrées restent
 * visibles et chaque icône a son infobulle.
 */
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const mode = useStudioStore((s) => s.mode);
  const pendingReminders = usePendingReminderCount();
  const iconOnly = useIconSidebar();
  const [closed, setClosed] = useState<Record<string, boolean>>({});

  return (
    <div className="flex flex-col gap-3 lg:sidebar-collapsed:gap-1">
      {NAV_SECTIONS.map((section) => {
        const open = !closed[section.id];
        const listId = `nav-list-${section.id}`;
        return (
          <div
            key={section.id}
            className="flex flex-col gap-0.5"
            role="group"
            aria-labelledby={`nav-${section.id}`}
          >
            <button
              id={`nav-${section.id}`}
              type="button"
              aria-expanded={open}
              aria-controls={listId}
              onClick={() => setClosed((c) => ({ ...c, [section.id]: open }))}
              className="flex h-8 cursor-pointer items-center justify-between rounded-md px-2 text-xs font-medium text-muted-foreground hover:text-foreground lg:sidebar-collapsed:hidden"
            >
              {section.label}
              <ChevronDown
                className={cn("size-3.5 transition-transform", !open && "-rotate-90")}
                aria-hidden="true"
              />
            </button>
            <ul
              id={listId}
              className={cn("flex-col gap-0.5", open ? "flex" : "hidden lg:sidebar-collapsed:flex")}
            >
              {section.items.map((item) => (
                <li key={item.id}>
                  <Item
                    item={item}
                    active={isActive(item, pathname, mode)}
                    badge={item.id === "calendar" ? pendingReminders : undefined}
                    iconOnly={iconOnly}
                    onNavigate={onNavigate}
                  />
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

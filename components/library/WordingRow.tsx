import type { CSSProperties } from "react";
import { getCategory } from "@/lib/categories/registry";
import { formatDate } from "@/lib/format";
import { PLATFORM_RULES } from "@/lib/platforms/rules";
import type { Wording } from "@/types/domain";
import { WordingBadges } from "./WordingBadges";
import { WordingMenu, type WordingAction } from "./WordingMenu";
import { Copy, Trash2 } from "lucide-react";
import { SwipeActions } from "@/components/ui/swipe-actions";

export const ROW_HEIGHT = 56;

export const excerptOf = (text: string) => text.replace(/\s+/g, " ").trim();
export const dateLabel = (w: Wording) =>
  w.date ? formatDate(w.date) : `ajoutée le ${formatDate(w.createdAt)}`;

interface WordingRowProps {
  wording: Wording;
  position: number;
  total: number;
  style: CSSProperties;
  onAction: (action: WordingAction, wording: Wording) => void;
}

/** Vue liste : une ligne dense par publication. */
export function WordingRow({ wording, position, total, style, onAction }: WordingRowProps) {
  const category = getCategory(wording.categoryId);
  return (
    <div
      role="listitem"
      aria-setsize={total}
      aria-posinset={position}
      style={style}
      className="absolute inset-x-0 border-b border-separator last:border-b-0"
    >
      <SwipeActions
        className="h-full"
        label={`Actions : ${excerptOf(wording.text)}`}
        leading={[
          { label: "Dupliquer", icon: Copy, onSelect: () => onAction("duplicate", wording) },
        ]}
        trailing={[
          {
            label: "Supprimer",
            icon: Trash2,
            destructive: true,
            onSelect: () => onAction("delete", wording),
          },
        ]}
      >
        <div className="flex h-full items-center gap-3 bg-surface px-3">
          <button
            type="button"
            onClick={() => onAction("consult", wording)}
            className="flex min-w-0 flex-1 cursor-pointer flex-col items-start text-left"
          >
            <span className="w-full truncate text-subheadline">{excerptOf(wording.text)}</span>
            <span className="w-full truncate text-footnote text-muted-foreground">
              {category?.label ?? "Sans catégorie"} · {PLATFORM_RULES[wording.platform].label} ·{" "}
              {dateLabel(wording)}
            </span>
          </button>
          <WordingBadges wording={wording} className="hidden sm:flex" />
          <WordingMenu wording={wording} onAction={onAction} />
        </div>
      </SwipeActions>
    </div>
  );
}

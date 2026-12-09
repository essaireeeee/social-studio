import type { Agenda } from "@/lib/dashboard/overview";
import { plural } from "@/lib/format";
import { StatCard } from "./StatCard";

export interface FiguresProps {
  /** Générations en brouillon ou modifiées. */
  pending?: number;
  agenda?: Agenda;
  ideas?: { today: number; week: number; realData: boolean };
  campaigns?: { active: number; draft: number };
}

function agendaDetail({ reminders, late }: Agenda) {
  if (!reminders && !late) return "Aucun rappel en attente";
  return (
    <>
      {reminders ? plural(reminders, "rappel à voir", "rappels à voir") : null}
      {reminders && late ? " · " : null}
      {late ? <span className="text-danger">{late} en retard</span> : null}
    </>
  );
}

function ideasDetail({ week, realData }: NonNullable<FiguresProps["ideas"]>) {
  if (!realData) return "Aucune donnée réelle pour l'instant";
  return week ? `${plural(week, "autre")} cette semaine` : "Rien d'autre cette semaine";
}

/**
 * Rangée de chiffres de l'Accueil (refonte R3) : des comptes de la base, sans tendance ni
 * pourcentage. Deux colonnes sur téléphone, quatre sur ordinateur.
 */
export function DashboardFigures({ pending, agenda, ideas, campaigns }: FiguresProps) {
  return (
    <section aria-label="Chiffres du jour" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard
        label="À valider"
        value={pending}
        detail="Brouillons et textes modifiés"
        href="/history"
      />
      <StatCard
        label="Prévu aujourd'hui"
        value={agenda?.todays.length}
        detail={agenda ? agendaDetail(agenda) : null}
        href="/calendar"
      />
      <StatCard
        label="Idées du jour"
        value={ideas?.today}
        detail={ideas ? ideasDetail(ideas) : null}
        href="/ideas"
      />
      <StatCard
        label="Campagnes en cours"
        value={campaigns?.active}
        detail={
          campaigns
            ? campaigns.draft
              ? plural(campaigns.draft, "brouillon")
              : "Aucun brouillon"
            : null
        }
        href="/campaigns"
      />
    </section>
  );
}

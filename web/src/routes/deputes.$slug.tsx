import { Link, createFileRoute } from "@tanstack/react-router";
import { Portrait } from "@/components/Portrait";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getMp } from "@/lib/data";
import { formatDate, pct } from "@/lib/format";

export const Route = createFileRoute("/deputes/$slug")({
  component: DeputyPage,
});

function DeputyPage() {
  const { slug } = Route.useParams();
  const mp = getMp(slug);
  if (!mp) {
    return <p className="text-muted-foreground">Député introuvable.</p>;
  }
  const stats = mp.stats as {
    absence_rate?: number | null;
    participation_rate?: number | null;
    sessions_absent?: number;
    sessions_eligible?: number;
    sessions_present?: number;
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Portrait
          photo={mp.photo}
          firstName={mp.first_name}
          lastName={mp.last_name}
          size={96}
          className="size-24!"
        />
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold sm:text-4xl">
            {mp.first_name} {mp.last_name}
          </h1>
          <p className="text-muted-foreground">
            {mp.party}
            {mp.mandate_start ? ` · mandat depuis le ${mp.mandate_start}` : ""}
            {mp.mandate_end ? ` · fin le ${mp.mandate_end}` : ""}
          </p>
          <p className="text-sm">
            <a
              href={mp.source_url}
              className="text-foreground underline-offset-2 hover:underline"
            >
              Fiche officielle à la Chambre
            </a>
          </p>
        </div>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard value={pct(stats.absence_rate)} label="taux d’absence" />
        <StatCard value={pct(stats.participation_rate)} label="participation aux votes" />
        <StatCard
          value={`${stats.sessions_present ?? "—"}/${stats.sessions_eligible ?? "—"}`}
          label="séances avec au moins un vote"
        />
        <StatCard
          value={stats.sessions_absent ?? "—"}
          label="séances sans vote, sans excuse relevée"
        />
      </section>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Séance</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead className="text-right">Votes pris</TableHead>
            <TableHead className="text-right">Participation</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {mp.history
            .slice()
            .reverse()
            .map((row) => (
              <TableRow key={row.session_id}>
                <TableCell>
                  <Link
                    to="/seances/$sessionId"
                    params={{ sessionId: row.session_id }}
                    className="font-medium text-foreground underline-offset-2 hover:underline"
                  >
                    {formatDate(row.date)}
                  </Link>
                  <div className="text-sm text-muted-foreground">{row.slot}</div>
                </TableCell>
                <TableCell>
                  {row.vote_count === 0 ? (
                    <Badge variant="outline">Pas de vote nominatif</Badge>
                  ) : (
                    <StatusBadge status={row.status} />
                  )}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {row.vote_count === 0 ? "—" : `${row.votes_taken}/${row.vote_count}`}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {row.vote_count === 0 ? "—" : pct(row.participation_rate)}
                </TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>
    </div>
  );
}

import { Link, createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { Portrait } from "@/components/Portrait";
import { StatStrip } from "@/components/StatStrip";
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
          size={80}
          className="size-20!"
        />
        <div className="min-w-0 space-y-2">
          <PageHeader
            title={`${mp.first_name} ${mp.last_name}`}
            meta={
              <>
                {mp.party}
                {mp.mandate_start ? ` · mandat depuis le ${mp.mandate_start}` : ""}
                {mp.mandate_end ? ` · fin le ${mp.mandate_end}` : ""}
              </>
            }
          />
          <a href={mp.source_url} className="text-link text-sm">
            Fiche officielle à la Chambre
          </a>
        </div>
      </div>

      <StatStrip
        items={[
          { value: pct(stats.absence_rate), label: "taux d’absence" },
          { value: pct(stats.participation_rate), label: "participation aux votes" },
          {
            value: `${stats.sessions_present ?? "—"}/${stats.sessions_eligible ?? "—"}`,
            label: "séances avec au moins un vote",
          },
          {
            value: stats.sessions_absent ?? "—",
            label: "séances sans vote, sans excuse relevée",
          },
        ]}
      />

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Séance</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead className="text-right">Votes pris</TableHead>
            <TableHead className="hidden text-right sm:table-cell">Participation</TableHead>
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
                    className="font-medium text-foreground hover:underline"
                  >
                    {formatDate(row.date)}
                  </Link>
                  <div className="text-sm text-muted-foreground">{row.slot}</div>
                </TableCell>
                <TableCell>
                  {row.vote_count === 0 ? (
                    <Badge variant="outline" className="h-6 px-2.5">
                      Pas de vote nominatif
                    </Badge>
                  ) : (
                    <StatusBadge status={row.status} />
                  )}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {row.vote_count === 0 ? "—" : `${row.votes_taken}/${row.vote_count}`}
                </TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">
                  {row.vote_count === 0 ? "—" : pct(row.participation_rate)}
                </TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>
    </div>
  );
}

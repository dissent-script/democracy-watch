import { Link, createFileRoute } from "@tanstack/react-router";
import { InfoIcon } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getSession, memberName, memberSlug } from "@/lib/data";
import { formatDate, pct } from "@/lib/format";

export const Route = createFileRoute("/seances/$sessionId")({
  component: SessionPage,
});

function SessionPage() {
  const { sessionId } = Route.useParams();
  const session = getSession(sessionId);
  if (!session) return <p className="text-muted-foreground">Séance introuvable.</p>;

  const groups = {
    present: session.attendance.filter((row) => row.status === "present"),
    excused: session.attendance.filter((row) => row.status === "excused"),
    absent: session.attendance.filter((row) => row.status === "absent"),
  };

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <h1 className="text-3xl font-semibold sm:text-4xl">Séance n° {session.number}</h1>
        <p className="text-muted-foreground">
          {formatDate(session.date)} · {session.slot}
          {session.provisional ? " · compte rendu provisoire" : ""}
        </p>
      </div>

      <Alert>
        <InfoIcon />
        <AlertDescription>
          Présent signifie « a pris part à au moins un vote nominatif ».{" "}
          {session.excused_list_found
            ? "La liste des excusés a été lue dans le compte rendu."
            : "Ce compte rendu ne publie pas de liste de membres excusés : les députés qui n’ont pas voté sont classés comme absents sans excuse relevée."}{" "}
          <a href={session.html_url}>Compte rendu HTML</a> · <a href={session.pdf_url}>PDF</a>
        </AlertDescription>
      </Alert>

      {session.votes.length === 0 ? (
        <p>Aucun vote nominatif n’a été relevé dans ce compte rendu. Aucun taux d’absence n’est calculé.</p>
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard value={session.votes.length} label="votes nominatifs" />
            <StatCard value={groups.present.length} label="ont voté au moins une fois" />
            <StatCard value={groups.excused.length} label="excusés" />
            <StatCard value={groups.absent.length} label="absents sans excuse relevée" />
          </section>

          <AttendanceTable title="Ont pris part à au moins un vote" rows={groups.present} />
          <AttendanceTable title="Excusés" rows={groups.excused} />
          <AttendanceTable title="Absents sans excuse relevée" rows={groups.absent} />

          <section className="space-y-4">
            <h2 className="text-2xl font-semibold">Votes</h2>
            {session.votes.map((vote) => (
              <article key={vote.number} className="space-y-2">
                <Separator />
                <h3 className="pt-3 text-base font-semibold">
                  Vote nominatif n° {vote.number} · {vote.yes.length} oui, {vote.no.length} non,{" "}
                  {vote.abstain.length} abstention{vote.abstain.length > 1 ? "s" : ""}
                </h3>
                <NameLine label="Oui" ids={vote.yes} />
                <NameLine label="Non" ids={vote.no} />
                <NameLine label="Abstention" ids={vote.abstain} />
              </article>
            ))}
          </section>
        </>
      )}
    </div>
  );
}

function AttendanceTable({
  title,
  rows,
}: {
  title: string;
  rows: Array<{
    slug: string;
    name: string;
    party: string;
    status: string;
    votes_taken: number;
    vote_count: number;
    participation_rate: number | null;
  }>;
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-2xl font-semibold">
        {title} ({rows.length})
      </h2>
      {rows.length === 0 ? (
        <p className="text-muted-foreground">Aucun député dans cette catégorie.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Député</TableHead>
              <TableHead>Groupe</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead className="text-right">Participation</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.slug}>
                <TableCell>
                  <Link
                    to="/deputes/$slug"
                    params={{ slug: row.slug }}
                    className="font-medium text-foreground underline-offset-2 hover:underline"
                  >
                    {row.name}
                  </Link>
                </TableCell>
                <TableCell>{row.party}</TableCell>
                <TableCell>
                  <StatusBadge status={row.status} />
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {row.votes_taken}/{row.vote_count} · {pct(row.participation_rate)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}

function NameLine({ label, ids }: { label: string; ids: string[] }) {
  if (ids.length === 0) return null;
  return (
    <p className="text-sm leading-relaxed text-muted-foreground">
      <strong className="text-foreground">{label}.</strong>{" "}
      {ids.map((id, index) => {
        const slug = memberSlug(id);
        const name = memberName(id);
        return (
          <span key={id}>
            {index > 0 ? ", " : ""}
            {slug ? (
              <Link
                to="/deputes/$slug"
                params={{ slug }}
                className="text-foreground underline-offset-2 hover:underline"
              >
                {name}
              </Link>
            ) : (
              name
            )}
          </span>
        );
      })}
    </p>
  );
}

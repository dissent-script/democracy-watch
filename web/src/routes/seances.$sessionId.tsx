import { Link, createFileRoute } from "@tanstack/react-router";
import { InfoIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { StatStrip } from "@/components/StatStrip";
import { StatusBadge } from "@/components/StatusBadge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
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
  const [query, setQuery] = useState("");
  const groups = useMemo(() => {
    const attendance = session?.attendance ?? [];
    return {
      present: attendance.filter((row) => row.status === "present"),
      excused: attendance.filter((row) => row.status === "excused"),
      absent: attendance.filter((row) => row.status === "absent"),
    };
  }, [session]);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const match = (rows: typeof groups.present) =>
      needle
        ? rows.filter((row) => `${row.name} ${row.party}`.toLowerCase().includes(needle))
        : rows;
    return {
      present: match(groups.present),
      excused: match(groups.excused),
      absent: match(groups.absent),
    };
  }, [groups, query]);

  if (!session) return <p className="text-muted-foreground">Séance introuvable.</p>;

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Séance n° ${session.number}`}
        meta={
          <>
            {formatDate(session.date)} · {session.slot}
            {session.provisional ? " · compte rendu provisoire" : ""}
          </>
        }
      />

      <Alert role="status">
        <InfoIcon />
        <AlertDescription>
          Présent signifie « a pris part à au moins un vote nominatif ».{" "}
          {session.excused_list_found
            ? "La liste des excusés a été lue dans le compte rendu."
            : "Ce compte rendu ne publie pas de liste de membres excusés : les députés qui n’ont pas voté sont classés comme absents sans excuse relevée."}{" "}
          <a href={session.html_url} className="text-link">
            Compte rendu HTML
          </a>
          {" · "}
          <a href={session.pdf_url} className="text-link">
            PDF
          </a>
        </AlertDescription>
      </Alert>

      {session.votes.length === 0 ? (
        <p>Aucun vote nominatif n’a été relevé dans ce compte rendu. Aucun taux d’absence n’est calculé.</p>
      ) : (
        <>
          <StatStrip
            items={[
              { value: session.votes.length, label: "votes nominatifs" },
              { value: groups.present.length, label: "ont voté au moins une fois" },
              { value: groups.excused.length, label: "excusés" },
              { value: groups.absent.length, label: "absents sans excuse relevée" },
            ]}
          />

          <div className="space-y-2">
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher un député ou un groupe"
              aria-label="Rechercher un député ou un groupe"
              className="max-w-sm"
            />
          </div>

          <AttendanceTable title="Ont pris part à au moins un vote" rows={filtered.present} />
          <AttendanceTable title="Excusés" rows={filtered.excused} />
          <AttendanceTable title="Absents sans excuse relevée" rows={filtered.absent} />

          <section className="space-y-5">
            <h2 className="text-xl font-semibold">Votes</h2>
            <div className="divide-y divide-border border-y border-border">
              {session.votes.map((vote) => (
                <article key={vote.number} className="space-y-2 py-4">
                  <h3 className="text-base font-semibold">
                    Vote nominatif n° {vote.number}
                    <span className="font-normal text-muted-foreground">
                      {" "}
                      · {vote.yes.length} oui, {vote.no.length} non, {vote.abstain.length}{" "}
                      abstention{vote.abstain.length > 1 ? "s" : ""}
                    </span>
                  </h3>
                  <NameLine label="Oui" ids={vote.yes} />
                  <NameLine label="Non" ids={vote.no} />
                  <NameLine label="Abstention" ids={vote.abstain} />
                </article>
              ))}
            </div>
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
      <h2 className="text-xl font-semibold">
        {title}{" "}
        <span className="font-normal text-muted-foreground">({rows.length})</span>
      </h2>
      {rows.length === 0 ? (
        <p className="text-muted-foreground">Aucun député dans cette catégorie.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Député</TableHead>
              <TableHead className="hidden sm:table-cell">Groupe</TableHead>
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
                    className="font-medium text-foreground hover:underline"
                  >
                    {row.name}
                  </Link>
                  <div className="text-sm text-muted-foreground sm:hidden">{row.party}</div>
                </TableCell>
                <TableCell className="hidden sm:table-cell">{row.party}</TableCell>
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
      <strong className="font-medium text-foreground">{label}.</strong>{" "}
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
                className="text-foreground hover:underline"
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

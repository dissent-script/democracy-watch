import { Link, createFileRoute } from "@tanstack/react-router";
import { InfoIcon } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { StatStrip } from "@/components/StatStrip";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getIndex } from "@/lib/data";
import { formatDate, pct } from "@/lib/format";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  const data = getIndex();
  const scored = data.sessions.filter((session) => session.vote_count > 0);
  const avg =
    scored.reduce((sum, session) => sum + (session.absence_rate ?? 0), 0) / (scored.length || 1);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Séances plénières"
        description="Pour chaque jour de séance, Democracy Watch indique la part des députés qui n’ont pris part à aucun vote nominatif. Un vote enregistré ne dit pas si l’élu a suivi le débat."
      />

      <Alert role="status">
        <InfoIcon />
        <AlertDescription>
          Ce n’est pas un relevé de présence physique : la Chambre ne publie pas qui se trouvait dans
          l’hémicycle. Les listes de membres excusés ne figurent plus dans les comptes rendus de la
          56<sup>e</sup> législature consultés pour cette période.
        </AlertDescription>
      </Alert>

      <StatStrip
        items={[
          { value: data.meta.counts.sessions, label: "séances dans la période" },
          { value: data.meta.counts.votes, label: "votes nominatifs" },
          { value: data.meta.counts.members, label: "députés suivis" },
          { value: pct(avg), label: "absence moyenne, séances avec vote" },
        ]}
      />

      <ul className="divide-y divide-border border-y border-border">
        {data.days
          .slice()
          .reverse()
          .map((day) => {
            const sessions = data.sessions.filter((session) =>
              day.session_ids.includes(session.id),
            );
            const target = sessions.find((session) => session.vote_count > 0) ?? sessions[0];
            return (
              <li key={day.date}>
                <div className="grid gap-3 py-4 sm:grid-cols-[minmax(0,18rem)_minmax(0,1fr)_4.75rem] sm:items-center sm:gap-6">
                  <div className="flex min-w-0 items-start justify-between gap-4 sm:block">
                    <div className="min-w-0">
                      <p className="font-medium">{formatDate(day.date)}</p>
                      <ul className="mt-1 space-y-0.5 text-sm text-muted-foreground">
                        {sessions.map((session) => (
                          <li key={session.id}>
                            <Link
                              to="/seances/$sessionId"
                              params={{ sessionId: session.id }}
                              className="font-medium text-foreground hover:underline"
                            >
                              Séance n° {session.number}
                            </Link>
                            {session.vote_count
                              ? ` · ${session.vote_count} votes`
                              : " · sans vote nominatif"}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <p className="shrink-0 text-lg font-semibold tabular-nums sm:hidden">
                      <Link
                        to="/seances/$sessionId"
                        params={{ sessionId: target.id }}
                        className="text-foreground no-underline hover:underline"
                      >
                        {day.absence_rate === null ? "—" : pct(day.absence_rate)}
                      </Link>
                    </p>
                  </div>
                  <div className="min-w-0">
                    {day.absence_rate === null ? (
                      <p className="text-sm text-muted-foreground">Aucun vote nominatif ce jour-là</p>
                    ) : (
                      <>
                        <div
                          className="h-2 overflow-hidden rounded-full bg-muted"
                          aria-hidden="true"
                        >
                          <div
                            className="h-full min-w-1 rounded-full bg-primary"
                            style={{
                              width: `${Math.max(2, Math.round((day.absence_rate ?? 0) * 100))}%`,
                            }}
                          />
                        </div>
                        <p className="mt-1.5 text-sm text-muted-foreground">
                          {day.absent} absences relevées sur {day.eligible} mandats,{" "}
                          {day.vote_count} votes
                        </p>
                      </>
                    )}
                  </div>
                  <p className="hidden text-right text-lg font-semibold tabular-nums sm:block">
                    <Link
                      to="/seances/$sessionId"
                      params={{ sessionId: target.id }}
                      className="text-foreground no-underline hover:underline"
                    >
                      {day.absence_rate === null ? "—" : pct(day.absence_rate)}
                    </Link>
                  </p>
                </div>
              </li>
            );
          })}
      </ul>
    </div>
  );
}

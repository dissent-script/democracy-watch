import { Link, createFileRoute } from "@tanstack/react-router";
import { InfoIcon } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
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
      <div className="space-y-3">
        <h1 className="text-3xl font-semibold sm:text-4xl">Séances plénières</h1>
        <p className="max-w-3xl text-muted-foreground leading-relaxed">
          Pour chaque jour de séance, Democracy Watch indique la part des députés qui n’ont pris part
          à aucun vote nominatif. Un vote enregistré ne dit pas si l’élu a suivi le débat.
        </p>
      </div>

      <Alert>
        <InfoIcon />
        <AlertDescription>
          Ce n’est pas un relevé de présence physique : la Chambre ne publie pas qui se trouvait dans
          l’hémicycle. Les listes de membres excusés ne figurent plus dans les comptes rendus de la
          56<sup>e</sup> législature consultés pour cette période.
        </AlertDescription>
      </Alert>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard value={data.meta.counts.sessions} label="séances dans la période" />
        <StatCard value={data.meta.counts.votes} label="votes nominatifs" />
        <StatCard value={data.meta.counts.members} label="députés suivis" />
        <StatCard value={pct(avg)} label="absence moyenne, séances avec vote" />
      </section>

      <div className="grid gap-3">
        {data.days
          .slice()
          .reverse()
          .map((day) => {
            const sessions = data.sessions.filter((session) =>
              day.session_ids.includes(session.id),
            );
            const target = sessions.find((session) => session.vote_count > 0) ?? sessions[0];
            return (
              <Card key={day.date} size="sm" className="shadow-sm transition-shadow hover:shadow-md">
                <CardContent className="grid gap-4 sm:grid-cols-[minmax(0,280px)_1fr_auto] sm:items-center">
                  <div>
                    <div className="font-medium">{formatDate(day.date)}</div>
                    <div className="mt-1 space-y-0.5 text-sm text-muted-foreground">
                      {sessions.map((session) => (
                        <div key={session.id}>
                          <Link
                            to="/seances/$sessionId"
                            params={{ sessionId: session.id }}
                            className="font-medium text-foreground underline-offset-2 hover:underline"
                          >
                            Séance n° {session.number}
                          </Link>
                          {session.vote_count
                            ? ` · ${session.vote_count} votes`
                            : " · sans vote nominatif"}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    {day.absence_rate === null ? (
                      <span className="text-sm text-muted-foreground">
                        Aucun vote nominatif ce jour-là
                      </span>
                    ) : (
                      <>
                        <div
                          className="h-2 overflow-hidden rounded-full bg-muted"
                          aria-hidden="true"
                        >
                          <div
                            className="h-full rounded-full bg-primary transition-[width] duration-500"
                            style={{
                              width: `${Math.round((day.absence_rate ?? 0) * 100)}%`,
                            }}
                          />
                        </div>
                        <div className="mt-1.5 text-sm text-muted-foreground">
                          {day.absent} absences relevées sur {day.eligible} mandats,{" "}
                          {day.vote_count} votes
                        </div>
                      </>
                    )}
                  </div>
                  <div className="text-right text-lg font-semibold tabular-nums">
                    <Link
                      to="/seances/$sessionId"
                      params={{ sessionId: target.id }}
                      className="text-foreground no-underline hover:underline"
                    >
                      {day.absence_rate === null ? "—" : pct(day.absence_rate)}
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
      </div>
    </div>
  );
}

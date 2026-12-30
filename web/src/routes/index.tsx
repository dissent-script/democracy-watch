import { Link, createFileRoute } from "@tanstack/react-router";
import { getIndex } from "../lib/data";
import { formatDate, pct } from "../lib/format";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  const data = getIndex();
  const scored = data.sessions.filter((session) => session.vote_count > 0);
  const avg =
    scored.reduce((sum, session) => sum + (session.absence_rate ?? 0), 0) / (scored.length || 1);

  return (
    <>
      <h1>Séances plénières</h1>
      <p className="lede">
        Pour chaque jour de séance, Democracy Watch indique la part des députés qui n’ont pris part à
        aucun vote nominatif. Un vote enregistré ne dit pas si l’élu a suivi le débat.
      </p>
      <p className="notice">
        Ce n’est pas un relevé de présence physique : la Chambre ne publie pas qui se trouvait dans
        l’hémicycle. Les listes de membres excusés ne figurent plus dans les comptes rendus de la
        56<sup>e</sup> législature consultés pour cette période.
      </p>
      <section className="stats">
        <div className="stat">
          <b>{data.meta.counts.sessions}</b>
          <span>séances dans la période</span>
        </div>
        <div className="stat">
          <b>{data.meta.counts.votes}</b>
          <span>votes nominatifs</span>
        </div>
        <div className="stat">
          <b>{data.meta.counts.members}</b>
          <span>députés suivis</span>
        </div>
        <div className="stat">
          <b>{pct(avg)}</b>
          <span>absence moyenne, séances avec vote</span>
        </div>
      </section>
      <div className="calendar">
        {data.days
          .slice()
          .reverse()
          .map((day) => {
            const sessions = data.sessions.filter((session) => day.session_ids.includes(session.id));
            const target = sessions.find((session) => session.vote_count > 0) ?? sessions[0];
            return (
              <div key={day.date} className="day">
                <div>
                  <strong>{formatDate(day.date)}</strong>
                  <div className="muted small">
                    {sessions.map((session) => (
                      <div key={session.id}>
                        <Link to="/seances/$sessionId" params={{ sessionId: session.id }}>
                          Séance n° {session.number}
                        </Link>
                        {session.vote_count ? ` · ${session.vote_count} votes` : " · sans vote nominatif"}
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  {day.absence_rate === null ? (
                    <span className="muted">Aucun vote nominatif ce jour-là</span>
                  ) : (
                    <>
                      <div className="bar" aria-hidden="true">
                        <i style={{ width: `${Math.round((day.absence_rate ?? 0) * 100)}%` }} />
                      </div>
                      <div className="muted small">
                        {day.absent} absences relevées sur {day.eligible} mandats, {day.vote_count} votes
                      </div>
                    </>
                  )}
                </div>
                <div className="rate">
                  <Link to="/seances/$sessionId" params={{ sessionId: target.id }}>
                    {day.absence_rate === null ? "—" : pct(day.absence_rate)}
                  </Link>
                </div>
              </div>
            );
          })}
      </div>
    </>
  );
}

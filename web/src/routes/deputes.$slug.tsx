import { Link, createFileRoute } from "@tanstack/react-router";
import { Portrait } from "../components/Portrait";
import { getMp } from "../lib/data";
import { formatDate, pct, statusLabel } from "../lib/format";

export const Route = createFileRoute("/deputes/$slug")({
  component: DeputyPage,
});

function DeputyPage() {
  const { slug } = Route.useParams();
  const mp = getMp(slug);
  if (!mp) {
    return <p>Député introuvable.</p>;
  }
  const stats = mp.stats as {
    absence_rate?: number | null;
    participation_rate?: number | null;
    sessions_absent?: number;
    sessions_eligible?: number;
    sessions_present?: number;
  };

  return (
    <>
      <div className="mp-head">
        <Portrait photo={mp.photo} firstName={mp.first_name} lastName={mp.last_name} size={96} />
        <div>
          <h1>
            {mp.first_name} {mp.last_name}
          </h1>
          <p className="lede" style={{ marginBottom: 0 }}>
            {mp.party}
            {mp.mandate_start ? ` · mandat depuis le ${mp.mandate_start}` : ""}
            {mp.mandate_end ? ` · fin le ${mp.mandate_end}` : ""}
          </p>
          <p className="small">
            <a href={mp.source_url}>Fiche officielle à la Chambre</a>
          </p>
        </div>
      </div>
      <section className="stats">
        <div className="stat">
          <b>{pct(stats.absence_rate)}</b>
          <span>taux d’absence</span>
        </div>
        <div className="stat">
          <b>{pct(stats.participation_rate)}</b>
          <span>participation aux votes</span>
        </div>
        <div className="stat">
          <b>
            {stats.sessions_present ?? "—"}/{stats.sessions_eligible ?? "—"}
          </b>
          <span>séances avec au moins un vote</span>
        </div>
        <div className="stat">
          <b>{stats.sessions_absent ?? "—"}</b>
          <span>séances sans vote, sans excuse relevée</span>
        </div>
      </section>
      <table>
        <thead>
          <tr>
            <th>Séance</th>
            <th>Statut</th>
            <th className="num">Votes pris</th>
            <th className="num">Participation</th>
          </tr>
        </thead>
        <tbody>
          {mp.history
            .slice()
            .reverse()
            .map((row) => (
              <tr key={row.session_id}>
                <td>
                  <Link to="/seances/$sessionId" params={{ sessionId: row.session_id }}>
                    {formatDate(row.date)}
                  </Link>
                  <div className="muted small">{row.slot}</div>
                </td>
                <td>
                  {row.vote_count === 0 ? (
                    <span className="muted">Pas de vote nominatif</span>
                  ) : (
                    <span className={`pill ${row.status}`}>{statusLabel(row.status)}</span>
                  )}
                </td>
                <td className="num">
                  {row.vote_count === 0 ? "—" : `${row.votes_taken}/${row.vote_count}`}
                </td>
                <td className="num">{row.vote_count === 0 ? "—" : pct(row.participation_rate)}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </>
  );
}

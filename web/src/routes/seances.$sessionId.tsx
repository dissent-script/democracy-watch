import { Link, createFileRoute } from "@tanstack/react-router";
import { getSession, memberName, memberSlug } from "../lib/data";
import { formatDate, pct, statusLabel } from "../lib/format";

export const Route = createFileRoute("/seances/$sessionId")({
  component: SessionPage,
});

function SessionPage() {
  const { sessionId } = Route.useParams();
  const session = getSession(sessionId);
  if (!session) return <p>Séance introuvable.</p>;

  const groups = {
    present: session.attendance.filter((row) => row.status === "present"),
    excused: session.attendance.filter((row) => row.status === "excused"),
    absent: session.attendance.filter((row) => row.status === "absent"),
  };

  return (
    <>
      <h1>
        Séance n° {session.number}
      </h1>
      <p className="lede">
        {formatDate(session.date)} · {session.slot}
        {session.provisional ? " · compte rendu provisoire" : ""}
      </p>
      <p className="notice">
        Présent signifie « a pris part à au moins un vote nominatif ».{" "}
        {session.excused_list_found
          ? "La liste des excusés a été lue dans le compte rendu."
          : "Ce compte rendu ne publie pas de liste de membres excusés : les députés qui n’ont pas voté sont classés comme absents sans excuse relevée."}{" "}
        <a href={session.html_url}>Compte rendu HTML</a> · <a href={session.pdf_url}>PDF</a>
      </p>
      {session.votes.length === 0 ? (
        <p>Aucun vote nominatif n’a été relevé dans ce compte rendu. Aucun taux d’absence n’est calculé.</p>
      ) : (
        <>
          <section className="stats">
            <div className="stat">
              <b>{session.votes.length}</b>
              <span>votes nominatifs</span>
            </div>
            <div className="stat">
              <b>{groups.present.length}</b>
              <span>ont voté au moins une fois</span>
            </div>
            <div className="stat">
              <b>{groups.excused.length}</b>
              <span>excusés</span>
            </div>
            <div className="stat">
              <b>{groups.absent.length}</b>
              <span>absents sans excuse relevée</span>
            </div>
          </section>
          <AttendanceTable title="Ont pris part à au moins un vote" rows={groups.present} />
          <AttendanceTable title="Excusés" rows={groups.excused} />
          <AttendanceTable title="Absents sans excuse relevée" rows={groups.absent} />
          <h2>Votes</h2>
          {session.votes.map((vote) => (
            <article className="vote" key={vote.number}>
              <h3>
                Vote nominatif n° {vote.number} · {vote.yes.length} oui, {vote.no.length} non,{" "}
                {vote.abstain.length} abstention{vote.abstain.length > 1 ? "s" : ""}
              </h3>
              <NameLine label="Oui" ids={vote.yes} />
              <NameLine label="Non" ids={vote.no} />
              <NameLine label="Abstention" ids={vote.abstain} />
            </article>
          ))}
        </>
      )}
    </>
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
    <section style={{ marginBottom: 22 }}>
      <h2>
        {title} ({rows.length})
      </h2>
      {rows.length === 0 ? (
        <p className="muted">Aucun député dans cette catégorie.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Député</th>
              <th>Groupe</th>
              <th>Statut</th>
              <th className="num">Participation</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.slug}>
                <td>
                  <Link to="/deputes/$slug" params={{ slug: row.slug }}>
                    {row.name}
                  </Link>
                </td>
                <td>{row.party}</td>
                <td>
                  <span className={`pill ${row.status}`}>{statusLabel(row.status)}</span>
                </td>
                <td className="num">
                  {row.votes_taken}/{row.vote_count} · {pct(row.participation_rate)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function NameLine({ label, ids }: { label: string; ids: string[] }) {
  if (ids.length === 0) return null;
  return (
    <p className="names">
      <strong>{label}.</strong>{" "}
      {ids.map((id, index) => {
        const slug = memberSlug(id);
        const name = memberName(id);
        return (
          <span key={id}>
            {index > 0 ? ", " : ""}
            {slug ? (
              <Link to="/deputes/$slug" params={{ slug }}>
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

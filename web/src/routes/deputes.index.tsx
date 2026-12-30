import { Link, createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Portrait } from "../components/Portrait";
import { getIndex } from "../lib/data";
import { pct } from "../lib/format";

export const Route = createFileRoute("/deputes/")({
  component: DeputiesPage,
});

type SortKey = "absence_rate" | "participation_rate" | "last_name" | "party";

function DeputiesPage() {
  const data = getIndex();
  const [query, setQuery] = useState("");
  const [party, setParty] = useState("tous");
  const [sort, setSort] = useState<SortKey>("absence_rate");
  const [desc, setDesc] = useState(true);
  const parties = Array.from(new Set(data.members.map((member) => member.party))).sort();

  const rows = useMemo(() => {
    const filtered = data.members.filter((member) => {
      const hay = `${member.first_name} ${member.last_name} ${member.party}`.toLowerCase();
      return hay.includes(query.toLowerCase()) && (party === "tous" || member.party === party);
    });
    return filtered.sort((a, b) => {
      let cmp = 0;
      if (sort === "last_name" || sort === "party") {
        cmp = String(a[sort]).localeCompare(String(b[sort]), "fr");
      } else {
        cmp = (a[sort] ?? -1) - (b[sort] ?? -1);
      }
      return desc ? -cmp : cmp;
    });
  }, [data.members, party, query, sort, desc]);

  return (
    <>
      <h1>Classement des députés</h1>
      <p className="lede">
        Le taux d’absence est la part des séances avec vote nominatif où le député n’a voté aucune
        fois. Le taux de participation mesure la part des votes de ces séances auxquels il a pris part.
      </p>
      <div className="toolbar">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Rechercher un nom"
          aria-label="Rechercher un nom"
        />
        <select value={party} onChange={(event) => setParty(event.target.value)} aria-label="Filtrer par parti">
          <option value="tous">Tous les groupes</option>
          {parties.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <button
          className={sort === "absence_rate" ? "active" : ""}
          onClick={() => {
            if (sort === "absence_rate") setDesc((value) => !value);
            else {
              setSort("absence_rate");
              setDesc(true);
            }
          }}
        >
          Absence
        </button>
        <button
          className={sort === "participation_rate" ? "active" : ""}
          onClick={() => {
            if (sort === "participation_rate") setDesc((value) => !value);
            else {
              setSort("participation_rate");
              setDesc(true);
            }
          }}
        >
          Participation
        </button>
        <button
          className={sort === "last_name" ? "active" : ""}
          onClick={() => {
            if (sort === "last_name") setDesc((value) => !value);
            else {
              setSort("last_name");
              setDesc(false);
            }
          }}
        >
          Nom
        </button>
      </div>
      <table>
        <thead>
          <tr>
            <th>Député</th>
            <th>Groupe</th>
            <th className="num">Absence</th>
            <th className="num">Participation</th>
            <th className="num">Séances sans vote</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((member) => (
            <tr key={member.id}>
              <td>
                <Link to="/deputes/$slug" params={{ slug: member.slug ?? member.id }} className="person">
                  <Portrait
                    photo={member.photo}
                    firstName={member.first_name}
                    lastName={member.last_name}
                    size={40}
                  />
                  <span>
                    {member.first_name} {member.last_name}
                  </span>
                </Link>
              </td>
              <td>{member.party}</td>
              <td className="num">{pct(member.absence_rate)}</td>
              <td className="num">{pct(member.participation_rate)}</td>
              <td className="num">
                {member.sessions_absent}/{member.sessions_eligible}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { getIndex } from "../lib/data";
import { pct } from "../lib/format";

export const Route = createFileRoute("/partis")({
  component: PartiesPage,
});

function PartiesPage() {
  const data = getIndex();
  const [sort, setSort] = useState<"absence_rate" | "participation_rate" | "party">("absence_rate");
  const rows = useMemo(() => {
    return data.parties.slice().sort((a, b) => {
      if (sort === "party") return a.party.localeCompare(b.party, "fr");
      return (b[sort] ?? -1) - (a[sort] ?? -1);
    });
  }, [data.parties, sort]);

  return (
    <>
      <h1>Classement des groupes</h1>
      <p className="lede">
        Les taux de groupe agrègent les séances éligibles de leurs membres. Ils décrivent la
        participation aux votes nominatifs, pas la discipline de vote.
      </p>
      <div className="toolbar">
        <button className={sort === "absence_rate" ? "active" : ""} onClick={() => setSort("absence_rate")}>
          Absence
        </button>
        <button
          className={sort === "participation_rate" ? "active" : ""}
          onClick={() => setSort("participation_rate")}
        >
          Participation
        </button>
        <button className={sort === "party" ? "active" : ""} onClick={() => setSort("party")}>
          Nom
        </button>
      </div>
      <table>
        <thead>
          <tr>
            <th>Groupe</th>
            <th className="num">Députés</th>
            <th className="num">Absence</th>
            <th className="num">Participation</th>
            <th className="num">Absences / séances</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((party) => (
            <tr key={party.party}>
              <td>{party.party}</td>
              <td className="num">{party.members}</td>
              <td className="num">{pct(party.absence_rate)}</td>
              <td className="num">{pct(party.participation_rate)}</td>
              <td className="num">
                {party.sessions_absent}/{party.sessions_eligible}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

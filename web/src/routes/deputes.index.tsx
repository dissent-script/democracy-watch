import { Link, createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Portrait } from "@/components/Portrait";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getIndex } from "@/lib/data";
import { pct } from "@/lib/format";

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

  function toggleSort(next: SortKey, defaultDesc: boolean) {
    if (sort === next) setDesc((value) => !value);
    else {
      setSort(next);
      setDesc(defaultDesc);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h1 className="text-3xl font-semibold sm:text-4xl">Classement des députés</h1>
        <p className="max-w-3xl text-muted-foreground leading-relaxed">
          Le taux d’absence est la part des séances avec vote nominatif où le député n’a voté aucune
          fois. Le taux de participation mesure la part des votes de ces séances auxquels il a pris
          part.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Rechercher un nom"
          aria-label="Rechercher un nom"
          className="max-w-xs"
        />
        <NativeSelect
          value={party}
          onChange={(event) => setParty(event.target.value)}
          aria-label="Filtrer par parti"
        >
          <NativeSelectOption value="tous">Tous les groupes</NativeSelectOption>
          {parties.map((item) => (
            <NativeSelectOption key={item} value={item}>
              {item}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Button
          variant={sort === "absence_rate" ? "secondary" : "outline"}
          size="sm"
          onClick={() => toggleSort("absence_rate", true)}
        >
          Absence{sort === "absence_rate" ? (desc ? " ↓" : " ↑") : ""}
        </Button>
        <Button
          variant={sort === "participation_rate" ? "secondary" : "outline"}
          size="sm"
          onClick={() => toggleSort("participation_rate", true)}
        >
          Participation{sort === "participation_rate" ? (desc ? " ↓" : " ↑") : ""}
        </Button>
        <Button
          variant={sort === "last_name" ? "secondary" : "outline"}
          size="sm"
          onClick={() => toggleSort("last_name", false)}
        >
          Nom{sort === "last_name" ? (desc ? " ↓" : " ↑") : ""}
        </Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Député</TableHead>
            <TableHead>Groupe</TableHead>
            <TableHead className="text-right">Absence</TableHead>
            <TableHead className="text-right">Participation</TableHead>
            <TableHead className="text-right">Séances sans vote</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((member) => (
            <TableRow key={member.id}>
              <TableCell>
                <Link
                  to="/deputes/$slug"
                  params={{ slug: member.slug ?? member.id }}
                  className="inline-flex items-center gap-2.5 font-medium text-foreground no-underline hover:underline"
                >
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
              </TableCell>
              <TableCell>{member.party}</TableCell>
              <TableCell className="text-right tabular-nums">{pct(member.absence_rate)}</TableCell>
              <TableCell className="text-right tabular-nums">
                {pct(member.participation_rate)}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {member.sessions_absent}/{member.sessions_eligible}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

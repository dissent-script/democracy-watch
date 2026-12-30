import { Link, createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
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
import { cn } from "@/lib/utils";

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

  function sortLabel(key: SortKey, label: string) {
    if (sort !== key) return label;
    return `${label} ${desc ? "↓" : "↑"}`;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Classement des députés"
        description="Le taux d’absence est la part des séances avec vote nominatif où le député n’a voté aucune fois. Le taux de participation mesure la part des votes de ces séances auxquels il a pris part."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Rechercher un nom"
          aria-label="Rechercher un nom"
          className="sm:max-w-xs"
        />
        <NativeSelect
          value={party}
          onChange={(event) => setParty(event.target.value)}
          aria-label="Filtrer par parti"
          className="w-full sm:w-auto"
        >
          <NativeSelectOption value="tous">Tous les groupes</NativeSelectOption>
          {parties.map((item) => (
            <NativeSelectOption key={item} value={item}>
              {item}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Trier le classement">
          <Button
            variant={sort === "absence_rate" ? "secondary" : "outline"}
            onClick={() => toggleSort("absence_rate", true)}
            aria-pressed={sort === "absence_rate"}
          >
            {sortLabel("absence_rate", "Absence")}
          </Button>
          <Button
            variant={sort === "participation_rate" ? "secondary" : "outline"}
            onClick={() => toggleSort("participation_rate", true)}
            aria-pressed={sort === "participation_rate"}
          >
            {sortLabel("participation_rate", "Participation")}
          </Button>
          <Button
            variant={sort === "last_name" ? "secondary" : "outline"}
            onClick={() => toggleSort("last_name", false)}
            aria-pressed={sort === "last_name"}
          >
            {sortLabel("last_name", "Nom")}
          </Button>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        {rows.length === 0
          ? "Aucun député ne correspond à cette recherche."
          : `${rows.length} député${rows.length > 1 ? "s" : ""}`}
      </p>

      {rows.length > 0 ? (
        <Table className="table-fixed">
          <TableHeader>
            <TableRow>
              <TableHead className="w-[68%] sm:w-[34%]">Député</TableHead>
              <TableHead className="hidden sm:table-cell sm:w-[22%]">Groupe</TableHead>
              <TableHead className="w-[32%] text-right sm:w-[14%]">Absence</TableHead>
              <TableHead className="hidden text-right sm:table-cell sm:w-[16%]">Participation</TableHead>
              <TableHead className="hidden text-right md:table-cell md:w-[14%]">Séances sans vote</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((member) => (
              <TableRow key={member.id}>
                <TableCell>
                  <Link
                    to="/deputes/$slug"
                    params={{ slug: member.slug ?? member.id }}
                    className="inline-flex items-center gap-3 font-medium text-foreground no-underline hover:underline"
                  >
                    <Portrait
                      photo={member.photo}
                      firstName={member.first_name}
                      lastName={member.last_name}
                      size={36}
                    />
                    <span className="min-w-0">
                      <span className="block whitespace-normal sm:whitespace-nowrap">
                        {member.first_name} {member.last_name}
                      </span>
                      <span className="block text-sm font-normal text-muted-foreground sm:hidden">
                        {member.party}
                      </span>
                    </span>
                  </Link>
                </TableCell>
                <TableCell className="hidden sm:table-cell">{member.party}</TableCell>
                <TableCell className="text-right tabular-nums">{pct(member.absence_rate)}</TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">
                  {pct(member.participation_rate)}
                </TableCell>
                <TableCell className={cn("hidden text-right tabular-nums md:table-cell")}>
                  {member.sessions_absent}/{member.sessions_eligible}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : null}
    </div>
  );
}

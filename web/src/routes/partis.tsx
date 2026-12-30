import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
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

export const Route = createFileRoute("/partis")({
  component: PartiesPage,
});

function PartiesPage() {
  const data = getIndex();
  const [sort, setSort] = useState<"absence_rate" | "participation_rate" | "party">(
    "absence_rate",
  );
  const rows = useMemo(() => {
    return data.parties.slice().sort((a, b) => {
      if (sort === "party") return a.party.localeCompare(b.party, "fr");
      return (b[sort] ?? -1) - (a[sort] ?? -1);
    });
  }, [data.parties, sort]);

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h1 className="text-3xl font-semibold sm:text-4xl">Classement des groupes</h1>
        <p className="max-w-3xl text-muted-foreground leading-relaxed">
          Les taux de groupe agrègent les séances éligibles de leurs membres. Ils décrivent la
          participation aux votes nominatifs, pas la discipline de vote.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          variant={sort === "absence_rate" ? "secondary" : "outline"}
          size="sm"
          onClick={() => setSort("absence_rate")}
        >
          Absence
        </Button>
        <Button
          variant={sort === "participation_rate" ? "secondary" : "outline"}
          size="sm"
          onClick={() => setSort("participation_rate")}
        >
          Participation
        </Button>
        <Button
          variant={sort === "party" ? "secondary" : "outline"}
          size="sm"
          onClick={() => setSort("party")}
        >
          Nom
        </Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Groupe</TableHead>
            <TableHead className="text-right">Députés</TableHead>
            <TableHead className="text-right">Absence</TableHead>
            <TableHead className="text-right">Participation</TableHead>
            <TableHead className="text-right">Absences / séances</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((party) => (
            <TableRow key={party.party}>
              <TableCell className="font-medium">{party.party}</TableCell>
              <TableCell className="text-right tabular-nums">{party.members}</TableCell>
              <TableCell className="text-right tabular-nums">{pct(party.absence_rate)}</TableCell>
              <TableCell className="text-right tabular-nums">
                {pct(party.participation_rate)}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {party.sessions_absent}/{party.sessions_eligible}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

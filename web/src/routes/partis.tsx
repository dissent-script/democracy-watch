import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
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
    <div className="space-y-8">
      <PageHeader
        title="Classement des groupes"
        description="Les taux de groupe agrègent les séances éligibles de leurs membres. Ils décrivent la participation aux votes nominatifs, pas la discipline de vote."
      />

      <div className="flex flex-wrap gap-2" role="group" aria-label="Trier le classement">
        <Button
          variant={sort === "absence_rate" ? "secondary" : "outline"}
          onClick={() => setSort("absence_rate")}
          aria-pressed={sort === "absence_rate"}
        >
          Absence
        </Button>
        <Button
          variant={sort === "participation_rate" ? "secondary" : "outline"}
          onClick={() => setSort("participation_rate")}
          aria-pressed={sort === "participation_rate"}
        >
          Participation
        </Button>
        <Button
          variant={sort === "party" ? "secondary" : "outline"}
          onClick={() => setSort("party")}
          aria-pressed={sort === "party"}
        >
          Nom
        </Button>
      </div>

      <Table className="table-fixed">
        <TableHeader>
          <TableRow>
            <TableHead className="w-[36%]">Groupe</TableHead>
            <TableHead className="w-[20%] text-right sm:w-[14%]">Députés</TableHead>
            <TableHead className="w-[44%] text-right sm:w-[16%]">Absence</TableHead>
            <TableHead className="hidden text-right sm:table-cell sm:w-[18%]">Participation</TableHead>
            <TableHead className="hidden text-right md:table-cell md:w-[16%]">Absences / séances</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((party) => (
            <TableRow key={party.party}>
              <TableCell className="font-medium">{party.party}</TableCell>
              <TableCell className="text-right tabular-nums">{party.members}</TableCell>
              <TableCell className="text-right tabular-nums">{pct(party.absence_rate)}</TableCell>
              <TableCell className="hidden text-right tabular-nums sm:table-cell">
                {pct(party.participation_rate)}
              </TableCell>
              <TableCell className="hidden text-right tabular-nums md:table-cell">
                {party.sessions_absent}/{party.sessions_eligible}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

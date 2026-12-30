import { createFileRoute } from "@tanstack/react-router";
import { InfoIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { getIndex } from "@/lib/data";

export const Route = createFileRoute("/methodologie")({
  component: MethodologyPage,
});

function MethodologyPage() {
  const meta = getIndex().meta;
  return (
    <article className="prose-dw mx-auto max-w-3xl space-y-6">
      <div className="space-y-3">
        <h1 className="text-3xl font-semibold sm:text-4xl">Méthodologie</h1>
        <p className="text-muted-foreground leading-relaxed">
          Democracy Watch est un site indépendant. Il ne mesure pas la présence physique des députés
          dans l’hémicycle : personne ne publie ce relevé. Il mesure seulement ce que les documents
          officiels permettent d’établir, séance plénière par séance plénière.
        </p>
      </div>

      <Alert>
        <InfoIcon />
        <AlertTitle>Rappel</AlertTitle>
        <AlertDescription>
          Pour la période couverte ici ({meta.period_start} → {meta.period_end}), les comptes rendus
          de la 56<sup>e</sup> législature ne publient plus la liste des excusés. Les non-votants
          sont donc classés comme absents sans excuse relevée.
        </AlertDescription>
      </Alert>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">Sources</h2>
        <ul className="list-disc space-y-2 pl-5 text-muted-foreground leading-relaxed">
          <li>
            Comptes rendus intégraux de la Chambre, version HTML : listes nominatives des votes
            (oui, non, abstention).
          </li>
          <li>
            Liste officielle des 150 députés, avec groupe politique, publiée par la Chambre.
          </li>
          <li>
            API open data{" "}
            <a href="https://data.dekamer.be/" className="text-foreground underline-offset-2 hover:underline">
              data.dekamer.be
            </a>{" "}
            pour les dates de mandat. Cette API ne fournit pas les votes nominatifs par député.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">Comment la « présence » est déduite</h2>
        <ul className="list-disc space-y-2 pl-5 text-muted-foreground leading-relaxed">
          <li>
            <strong className="text-foreground">A voté</strong> : le député figure dans au moins un
            vote nominatif de la séance.
          </li>
          <li>
            <strong className="text-foreground">Excusé</strong> : le député figure sur la liste des
            membres excusés, lorsque cette liste est publiée.
          </li>
          <li>
            <strong className="text-foreground">Absent sans excuse relevée</strong> : le mandat
            couvre la date de séance, le député n’a pris part à aucun vote nominatif, et il n’est
            pas listé comme excusé.
          </li>
        </ul>
        <p className="text-muted-foreground leading-relaxed">
          Le taux de participation d’un député pour une séance est la part des votes nominatifs de
          cette séance auxquels il a effectivement pris part. Il permet de repérer une présence
          limitée à un seul vote.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">Limites</h2>
        <ul className="list-disc space-y-2 pl-5 text-muted-foreground leading-relaxed">
          <li>Un vote enregistré ne signifie pas que le député a suivi le débat.</li>
          <li>
            Une mission officielle, une maladie ou un congé parental n’apparaissent comme excuse que
            s’ils sont déclarés et publiés.
          </li>
          <li>
            Les séances sans vote nominatif sont affichées, mais elles n’entrent pas dans les taux.
          </li>
          <li>Les comptes rendus provisoires peuvent encore être corrigés par la Chambre.</li>
          <li>
            Le rapprochement des noms tient compte des accents, des noms composés et des homonymes.
            Les noms non reconnus sont journalisés par le pipeline.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">Période et mise à jour</h2>
        <p className="text-muted-foreground leading-relaxed">
          Cette preuve de concept couvre les séances du {meta.period_start} au {meta.period_end}. Le
          pipeline est conçu pour être relancé chaque semaine et pour pouvoir remonter jusqu’au début
          de la législature. Dernière génération des données : {meta.generated_at}.
        </p>
        <p className="text-muted-foreground leading-relaxed">
          Noms non appariés lors de cette génération : {meta.counts.unmatched_names}. Votes lus :{" "}
          {meta.counts.votes}. Séances : {meta.counts.sessions}.
        </p>
      </section>
    </article>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { getIndex } from "@/lib/data";

export const Route = createFileRoute("/credits")({
  component: CreditsPage,
});

function CreditsPage() {
  const meta = getIndex().meta;
  return (
    <article className="max-w-3xl space-y-8">
      <PageHeader
        title="Crédits"
        description="Democracy Watch est un projet indépendant et neutre. Il n’est affilié à aucun parti, à aucun groupe politique, ni à la Chambre des représentants."
      />

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Données</h2>
        <p className="leading-relaxed text-foreground/90">
          Les votes, la liste des députés et les dates de mandat proviennent de sources officielles
          de la Chambre des représentants de Belgique : comptes rendus intégraux, pages des membres
          et portail open data.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Portraits</h2>
        {meta.photos_enabled ? (
          <p className="leading-relaxed text-foreground/90">
            Les portraits affichés sont les photographies officielles publiées par la Chambre.{" "}
            {meta.photos_credit}. Lorsqu’un portrait manque, le site affiche les initiales du
            député.
          </p>
        ) : (
          <p className="leading-relaxed text-foreground/90">
            L’affichage des portraits officiels est désactivé. Le site montre uniquement les
            initiales des députés.
          </p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Code</h2>
        <p className="leading-relaxed text-foreground/90">
          Le pipeline de collecte et le site sont publiés dans le dépôt du projet. Les données
          dérivées peuvent être réutilisées en citant la Chambre comme source primaire et Democracy
          Watch comme traitement.
        </p>
      </section>
    </article>
  );
}

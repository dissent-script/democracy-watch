import { createFileRoute } from "@tanstack/react-router";
import { getIndex } from "@/lib/data";

export const Route = createFileRoute("/credits")({
  component: CreditsPage,
});

function CreditsPage() {
  const meta = getIndex().meta;
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-3">
        <h1 className="text-3xl font-semibold sm:text-4xl">Crédits</h1>
        <p className="text-muted-foreground leading-relaxed">
          Democracy Watch est un projet indépendant et neutre. Il n’est affilié à aucun parti, à
          aucun groupe politique, ni à la Chambre des représentants.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">Données</h2>
        <p className="text-muted-foreground leading-relaxed">
          Les votes, la liste des députés et les dates de mandat proviennent de sources officielles
          de la Chambre des représentants de Belgique : comptes rendus intégraux, pages des membres
          et portail open data.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">Portraits</h2>
        {meta.photos_enabled ? (
          <p className="text-muted-foreground leading-relaxed">
            Les portraits affichés sont les photographies officielles publiées par la Chambre.{" "}
            {meta.photos_credit}. Lorsqu’un portrait manque, le site affiche les initiales du
            député.
          </p>
        ) : (
          <p className="text-muted-foreground leading-relaxed">
            L’affichage des portraits officiels est désactivé. Le site montre uniquement les
            initiales des députés.
          </p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">Code</h2>
        <p className="text-muted-foreground leading-relaxed">
          Le pipeline de collecte et le site sont publiés dans le dépôt du projet. Les données
          dérivées peuvent être réutilisées en citant la Chambre comme source primaire et Democracy
          Watch comme traitement.
        </p>
      </section>
    </article>
  );
}

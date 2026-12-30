import { createFileRoute } from "@tanstack/react-router";
import { getIndex } from "../lib/data";

export const Route = createFileRoute("/credits")({
  component: CreditsPage,
});

function CreditsPage() {
  const meta = getIndex().meta;
  return (
    <article className="prose">
      <h1>Crédits</h1>
      <p>
        Democracy Watch est un projet indépendant et neutre. Il n’est affilié à aucun parti, à aucun
        groupe politique, ni à la Chambre des représentants.
      </p>
      <h2>Données</h2>
      <p>
        Les votes, la liste des députés et les dates de mandat proviennent de sources officielles de
        la Chambre des représentants de Belgique : comptes rendus intégraux, pages des membres et
        portail open data.
      </p>
      <h2>Portraits</h2>
      {meta.photos_enabled ? (
        <p>
          Les portraits affichés sont les photographies officielles publiées par la Chambre.{" "}
          {meta.photos_credit}. Lorsqu’un portrait manque, le site affiche les initiales du député.
        </p>
      ) : (
        <p>
          L’affichage des portraits officiels est désactivé. Le site montre uniquement les initiales
          des députés.
        </p>
      )}
      <h2>Code</h2>
      <p>
        Le pipeline de collecte et le site sont publiés dans le dépôt du projet. Les données
        dérivées peuvent être réutilisées en citant la Chambre comme source primaire et Democracy
        Watch comme traitement.
      </p>
    </article>
  );
}

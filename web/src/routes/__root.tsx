import { HeadContent, Link, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { getIndex } from "../lib/data";
import appCss from "../styles.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      {
        title: "Democracy Watch — Absentéisme à la Chambre",
      },
      {
        name: "description",
        content:
          "Suivi indépendant de la participation des députés fédéraux belges aux votes nominatifs en séance plénière.",
      },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Libre+Franklin:wght@400;550;650;700&family=Source+Serif+4:wght@560;650&display=swap",
      },
    ],
  }),
  component: RootComponent,
});

function RootComponent() {
  const meta = getIndex().meta;
  return (
    <RootDocument>
      <div className="shell">
        <header className="topbar">
          <div className="topbar-inner">
            <Link to="/" className="brand">
              <strong>Democracy Watch</strong>
              <span>Chambre des représentants · législature {meta.legislature}</span>
            </Link>
            <nav>
              <Link to="/" activeProps={{ className: "active" }}>
                Séances
              </Link>
              <Link to="/deputes" activeProps={{ className: "active" }}>
                Députés
              </Link>
              <Link to="/partis" activeProps={{ className: "active" }}>
                Partis
              </Link>
              <Link to="/methodologie" activeProps={{ className: "active" }}>
                Méthodologie
              </Link>
              <Link to="/credits" activeProps={{ className: "active" }}>
                Crédits
              </Link>
            </nav>
          </div>
        </header>
        <main className="page">
          <Outlet />
        </main>
        <footer>
          <div className="footer-inner">
            Données issues des comptes rendus officiels. Dernière mise à jour : {meta.generated_at.slice(0, 10)}.
            La participation à un vote n’est pas une mesure de présence physique.
          </div>
        </footer>
      </div>
    </RootDocument>
  );
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

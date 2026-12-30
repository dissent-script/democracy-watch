import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { getIndex } from "@/lib/data";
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
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  component: RootComponent,
});

function RootComponent() {
  const meta = getIndex().meta;
  return (
    <RootDocument>
      <div className="flex min-h-svh flex-col">
        <SiteHeader legislature={meta.legislature} />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
          <Outlet />
        </main>
        <footer className="border-t border-border">
          <div className="mx-auto w-full max-w-6xl px-4 py-5 text-sm leading-relaxed text-muted-foreground sm:px-6">
            Données issues des comptes rendus officiels. Dernière mise à jour :{" "}
            {meta.generated_at.slice(0, 10)}. La participation à un vote n’est pas une mesure de
            présence physique.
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

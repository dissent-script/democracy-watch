import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

const links = [
  { to: "/", label: "Séances" },
  { to: "/deputes", label: "Députés" },
  { to: "/partis", label: "Partis" },
  { to: "/methodologie", label: "Méthodologie" },
  { to: "/credits", label: "Crédits" },
] as const;

export function SiteHeader({ legislature }: { legislature: number | string }) {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Link to="/" className="shrink-0 no-underline">
          <span className="block text-lg font-semibold tracking-tight text-foreground">
            Democracy Watch
          </span>
          <span className="block text-xs text-muted-foreground">
            Chambre des représentants · législature {legislature}
          </span>
        </Link>
        <nav
          aria-label="Principale"
          className="-mx-1 flex flex-nowrap gap-0.5 overflow-x-auto px-1 [scrollbar-width:none] sm:gap-1 [&::-webkit-scrollbar]:hidden"
        >
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              activeOptions={link.to === "/" ? { exact: true } : undefined}
              className={cn(
                "inline-flex h-9 shrink-0 items-center rounded-full px-2 text-xs font-medium text-muted-foreground no-underline transition-colors hover:bg-muted hover:text-foreground sm:px-3 sm:text-sm",
              )}
              activeProps={{
                className: "bg-muted text-foreground",
                "aria-current": "page",
              }}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

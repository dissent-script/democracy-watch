import { Link } from "@tanstack/react-router";
import { buttonVariants } from "@/components/ui/button";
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
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Link to="/" className="group flex flex-col no-underline">
          <span className="font-heading text-xl font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary">
            Democracy Watch
          </span>
          <span className="text-xs text-muted-foreground">
            Chambre des représentants · législature {legislature}
          </span>
        </Link>
        <nav aria-label="Principale" className="flex flex-wrap gap-1">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              activeOptions={link.to === "/" ? { exact: true } : undefined}
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "text-muted-foreground",
              )}
              activeProps={{
                className: cn(
                  buttonVariants({ variant: "secondary", size: "sm" }),
                  "text-foreground",
                ),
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

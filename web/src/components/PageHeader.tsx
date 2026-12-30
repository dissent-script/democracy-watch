import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  meta,
}: {
  title: ReactNode;
  description?: ReactNode;
  meta?: ReactNode;
}) {
  return (
    <header className="space-y-3">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-[2rem]">{title}</h1>
      {meta ? <p className="text-sm text-muted-foreground">{meta}</p> : null}
      {description ? (
        <p className="max-w-2xl text-base leading-relaxed text-foreground/80">{description}</p>
      ) : null}
    </header>
  );
}

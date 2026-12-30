import type { ReactNode } from "react";

export function StatStrip({
  items,
}: {
  items: Array<{ value: ReactNode; label: string }>;
}) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-y border-border py-5 lg:grid-cols-4 lg:gap-x-8">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dd className="text-2xl font-semibold tracking-tight tabular-nums">{item.value}</dd>
          <dt className="mt-1 min-h-10 text-sm leading-snug text-muted-foreground">{item.label}</dt>
        </div>
      ))}
    </dl>
  );
}

import { Badge } from "@/components/ui/badge";
import { statusLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

const statusClass: Record<string, string> = {
  present:
    "border-transparent bg-[color-mix(in_oklch,var(--chart-3)_18%,transparent)] text-[color-mix(in_oklch,var(--chart-5)_85%,var(--foreground))]",
  excused:
    "border-transparent bg-secondary text-secondary-foreground",
  absent:
    "border-transparent bg-destructive/10 text-destructive",
};

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn(statusClass[status] ?? "", className)}
    >
      {statusLabel(status)}
    </Badge>
  );
}

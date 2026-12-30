import { Badge } from "@/components/ui/badge";
import { statusLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

const statusClass: Record<string, string> = {
  present: "border-border bg-secondary text-secondary-foreground",
  excused: "border-border bg-muted text-foreground",
  absent: "border-transparent bg-destructive/12 text-destructive",
};

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  return (
    <Badge variant="outline" className={cn("h-6 px-2.5 text-xs", statusClass[status] ?? "", className)}>
      {statusLabel(status)}
    </Badge>
  );
}

export function pct(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `${(value * 100).toLocaleString("fr-BE", { maximumFractionDigits: 1 })} %`;
}

export function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("fr-BE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatDateShort(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("fr-BE", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  });
}

export function statusLabel(status: string): string {
  if (status === "present") return "A voté";
  if (status === "excused") return "Excusé";
  if (status === "absent") return "Absent sans excuse relevée";
  return status;
}

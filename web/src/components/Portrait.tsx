import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getIndex } from "@/lib/data";
import { cn } from "@/lib/utils";

export function Portrait({
  photo,
  firstName,
  lastName,
  size = 56,
  className,
}: {
  photo?: string | null;
  firstName: string;
  lastName: string;
  size?: number;
  className?: string;
}) {
  const enabled = getIndex().meta.photos_enabled;
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  const avatarSize = size >= 80 ? "lg" : size <= 32 ? "sm" : "default";

  return (
    <Avatar
      size={avatarSize}
      className={cn("bg-muted", className)}
      style={{ width: size, height: size }}
    >
      {enabled && photo ? (
        <AvatarImage src={photo} alt="" />
      ) : null}
      <AvatarFallback aria-hidden="true" className="text-[0.7em] font-semibold text-primary">
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}

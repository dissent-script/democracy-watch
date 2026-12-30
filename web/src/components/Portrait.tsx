import { getIndex } from "../lib/data";

export function Portrait({
  photo,
  firstName,
  lastName,
  size = 56,
}: {
  photo?: string | null;
  firstName: string;
  lastName: string;
  size?: number;
}) {
  const enabled = getIndex().meta.photos_enabled;
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  if (enabled && photo) {
    return (
      <img
        className="portrait"
        src={photo}
        alt=""
        width={size}
        height={size}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span className="portrait fallback" style={{ width: size, height: size }} aria-hidden="true">
      {initials}
    </span>
  );
}

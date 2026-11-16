import { cx } from "../cx";
import { Avatar } from "./Avatar";

/**
 * Avatar stack (COMPONENTS.md): 2 or 3 avatars overlapping by about 35% of their size, each with a 2px ring in the colour of the surface
 * behind it (`on`). It is always followed by text that names the people ("Meera and Arun are going"), so `label` is required.
 */
type Person = { id: number | string; name: string; photo?: string | null };
type StackSize = 20 | 28 | 36;

const OVERLAP: Record<StackSize, string> = { 20: "-ml-1.75", 28: "-ml-2.5", 36: "-ml-3" };

export function AvatarStack({ people, label, size = 20, on = "surface", className }: { people: Person[]; label: string; size?: StackSize; on?: "bg" | "surface"; className?: string }) {
  const shown = people.slice(0, 3);
  return (
    <span className={cx("flex items-center gap-1.5 text-subhead text-text-secondary", className)}>
      <span aria-hidden className="flex">
        {shown.map((p, i) => (
          <span key={p.id} className={cx("rounded-full ring-2", on === "bg" ? "ring-bg" : "ring-surface", i > 0 && OVERLAP[size])}>
            <Avatar id={p.id} name={p.name} src={p.photo ?? null} size={size} />
          </span>
        ))}
      </span>
      {label}
    </span>
  );
}

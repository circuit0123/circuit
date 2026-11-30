import { cx } from "../cx";
import { BackIcon } from "./icons";
import { IconButton } from "./IconButton";

/**
 * Nav header (COMPONENTS.md, Home screen): 56px, the Circuit lockup or a Back button on the left, an optional centred title, actions on the
 * right. Content slides in once (`enter`). The top padding keeps it clear of a phone's status bar.
 */
export function NavHeader({ leading, title, trailing, className }: { leading?: React.ReactNode; title?: string; trailing?: React.ReactNode; className?: string }) {
  return (
    <header className={cx("enter relative flex min-h-14 items-center justify-between gap-2 pl-4 pr-2 pt-[env(safe-area-inset-top)]", className)}>
      <div className="flex min-w-0 flex-1 items-center">{leading}</div>
      {title && <p className="max-w-1/2 truncate text-headline text-text">{title}</p>}
      <div className="flex flex-1 items-center justify-end gap-1">{trailing}</div>
    </header>
  );
}

/** Back (kit back icon, 44px). `to` is where it goes, said out loud: "Back to Home". Pass `onNavigate` to route client side. */
export function BackButton({ to, href, onNavigate }: { to?: string; href: string; onNavigate?: () => void }) {
  return <IconButton label={to ? `Back to ${to}` : "Back"} href={href} onNavigate={onNavigate}><BackIcon size={22} /></IconButton>;
}

import { cx } from "../cx";

/**
 * Icon button (COMPONENTS.md): 44px circle, white at 8%, a 22px icon, an optional 8px status dot (unread). The `label` is required:
 * an icon alone says nothing to a screen reader. With `href` it is a link; the app passes `onNavigate` to route client side
 * (this package doesn't know the router), and a modified click (new tab) still goes to the browser.
 */
type Common = { label: string; children: React.ReactNode; dot?: boolean; className?: string };
type AsButton = Common & { onClick: () => void; href?: undefined; onNavigate?: undefined };
type AsLink = Common & { href: string; onNavigate?: () => void; onClick?: undefined };

const BASE = "tap duration-fast relative flex size-11 shrink-0 items-center justify-center rounded-full bg-white/8 text-text";

export function IconButton(p: AsButton | AsLink) {
  const inner = (
    <>
      {p.children}
      {p.dot && <span aria-hidden className="absolute right-2.5 top-2.5 size-2 rounded-full bg-accent ring-2 ring-bg" />}
    </>
  );
  if (p.href !== undefined) {
    const onNavigate = p.onNavigate;
    return (
      <a
        href={p.href}
        aria-label={p.label}
        className={cx(BASE, p.className)}
        onClick={onNavigate ? (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); onNavigate(); } : undefined}
      >
        {inner}
      </a>
    );
  }
  return <button type="button" aria-label={p.label} onClick={p.onClick} className={cx(BASE, p.className)}>{inner}</button>;
}

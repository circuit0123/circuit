import { cx } from "../cx";

/**
 * Bottom bar (COMPONENTS.md): where a screen's one primary action lives, sticky at the bottom with a hairline above it. Optional `note`
 * is the trust copy ("Only Meera sees this first") and sits above the action. One primary button per screen: put exactly one in here.
 * `flat` is for inside a Sheet, which already has its own surface and padding: no hairline, no fill, not sticky.
 */
export function BottomBar({ note, children, flat, className }: { note?: React.ReactNode; children: React.ReactNode; flat?: boolean; className?: string }) {
  return (
    <div className={cx(flat ? "pt-3" : "sticky bottom-0 z-10 border-t border-border bg-bg/94 px-4 pb-[env(safe-area-inset-bottom)] pt-3", className)}>
      {note && <p className="mb-3 text-subhead text-text-secondary">{note}</p>}
      {children}
    </div>
  );
}

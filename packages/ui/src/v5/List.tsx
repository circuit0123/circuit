import { cx } from "../cx";
import { ChevronIcon } from "./icons";

/**
 * Grouped list and row (COMPONENTS.md): a `surface` panel with radius `md` and 16px side margins; rows are 52px tall (64px with a subtitle)
 * with a 1px `border` between them. A row can have a 40px icon tile and trailing content: a chevron, a Switch, a Stepper, a Tag or any node.
 * A row is a link (`href`), a button (`onClick`) or static. A row that holds a Switch or Stepper is static: no control inside another.
 */
export function GroupedList({ header, children, flush, className }: { header?: string; children: React.ReactNode; /** No side margins: the parent already sets the screen's 16px inset. */ flush?: boolean; className?: string }) {
  return (
    <section className={cx(!flush && "mx-4", className)}>
      {header && <h2 className="mb-2 text-subhead font-medium text-text-secondary">{header}</h2>}
      <ul className="divide-y divide-border overflow-hidden rounded-md bg-surface">{children}</ul>
    </section>
  );
}

type RowProps = {
  title: string;
  subtitle?: string;
  /** The icon inside the 40px tile. */
  icon?: React.ReactNode;
  /** Something that replaces the tile, such as an Avatar. */
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  className?: string;
} & ({ href: string; onNavigate?: () => void; onClick?: undefined } | { onClick: () => void; href?: undefined; onNavigate?: undefined } | { href?: undefined; onClick?: undefined; onNavigate?: undefined });

/** The usual trailing mark for a row that opens something. */
export const RowChevron = () => <span className="text-icon-muted"><ChevronIcon size={20} /></span>;

export function Row(p: RowProps) {
  const body = (
    <>
      {p.leading}
      {p.icon && !p.leading && <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-tile bg-surface-raised text-text-secondary">{p.icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block text-callout font-semibold">{p.title}</span>
        {p.subtitle && <span className="block text-subhead text-text-secondary">{p.subtitle}</span>}
      </span>
      {p.trailing}
    </>
  );
  const row = cx("flex w-full items-center gap-3 px-4 py-2 text-left text-text", p.subtitle ? "min-h-16" : "min-h-13", p.className);
  return (
    <li>
      {p.href !== undefined ? (
        <a
          href={p.href}
          className={cx(row, "tap duration-fast")}
          onClick={p.onNavigate ? (e) => { const go = p.onNavigate; if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go?.(); } : undefined}
        >
          {body}
        </a>
      ) : p.onClick ? (
        <button type="button" onClick={p.onClick} className={cx(row, "tap duration-fast")}>{body}</button>
      ) : (
        <div className={row}>{body}</div>
      )}
    </li>
  );
}

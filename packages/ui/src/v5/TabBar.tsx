import { cx } from "../cx";
import type { ComponentType } from "react";

/**
 * Tab bar (COMPONENTS.md): four tabs, 49px of tabs plus the home-indicator area, 94% `bg` with a hairline on top. Each tab is a 24px icon
 * and an 11px label; the active one has an accent icon, a `text` label in 600 and `aria-current="page"`. A count badge is an 18px accent
 * pill and is part of the accessible name ("Intros, 3 new"). Phones only; the desktop rail lives in the app shell.
 */
export type TabIcon = ComponentType<{ size?: number; strokeWidth?: number }>;
export type TabV5 = { id: string; label: string; href: string; Icon: TabIcon; badge?: number };

type Props = {
  tabs: TabV5[];
  /** The shown tab, or null on a pushed screen (the shell doesn't draw the bar there, but /design may). */
  active: string | null;
  onSelect: (id: string) => void;
  /** Draw in the flow instead of fixed to the bottom of phones. For /design. */
  inline?: boolean;
  /** Accessible name of the navigation. Default "Main"; only /design needs to tell several bars apart. */
  label?: string;
};

export function TabBar({ tabs, active, onSelect, inline, label = "Main" }: Props) {
  return (
    <nav aria-label={label} className={cx("border-t border-border bg-bg/94 px-2 pb-[env(safe-area-inset-bottom)]", inline ? "relative" : "fixed inset-x-0 bottom-0 z-30 lg:hidden")}>
      <ul className="grid grid-cols-4">
        {tabs.map((t) => {
          const on = t.id === active;
          const badge = t.badge && t.badge > 0 ? t.badge : 0;
          return (
            <li key={t.id}>
              <a
                href={t.href}
                aria-current={on ? "page" : undefined}
                aria-label={badge ? `${t.label}, ${badge} new` : undefined}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
                  e.preventDefault();
                  onSelect(t.id);
                }}
                className={cx("tap duration-fast relative flex h-12.25 min-h-11 flex-col items-center justify-center gap-0.75", on ? "text-text" : "text-text-tertiary")}
              >
                <span className={on ? "text-accent" : "text-icon-muted"}><t.Icon size={24} strokeWidth={on ? 2 : 1.75} /></span>
                <span className={cx("text-tab", on ? "font-semibold" : "font-medium")}>{t.label}</span>
                {/* The count is drawn by CSS (data-count), not written as text: the name ("Intros, 3 new") is the aria-label, and axe's
                    label-content-name rule would otherwise compare it with a bare "3". */}
                {badge > 0 && (
                  <span
                    aria-hidden
                    data-count={badge > 9 ? "9+" : badge}
                    className="absolute left-1/2 top-1 ml-1.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full border-2 border-bg bg-accent px-1 text-tab font-bold text-on-accent after:content-[attr(data-count)]"
                  />
                )}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

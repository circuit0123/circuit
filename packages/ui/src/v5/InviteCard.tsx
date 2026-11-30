import { cx } from "../cx";
import { firstName } from "../LiveWire";
import { Avatar } from "./Avatar";
import { VouchIcon } from "./icons";

/**
 * Invite card, one introduction shown as an invitation to meet (COMPONENTS.md): a 264px card with a 148px cover, a status pill, the title,
 * a line of meta and, only when a real mutual connection vouches, "<First name> vouches" with the vouch icon. The whole card is one link
 * to the intro. States: New today, Waiting, Requested, Connected. `cover` is the person's photo or art; the card draws a plain block if
 * there is none.
 */
export type InviteStatus = "new" | "waiting" | "requested" | "connected";

const PILL: Record<InviteStatus, string> = { new: "New today", waiting: "Waiting", requested: "Requested", connected: "Connected" };

type Props = {
  title: string;
  meta: string;
  status: InviteStatus;
  cover?: React.ReactNode;
  voucher?: { id: number | string; name: string; photo?: string | null } | null;
  href: string;
  onNavigate?: () => void;
  className?: string;
};

export function InviteCard({ title, meta, status, cover, voucher, href, onNavigate, className }: Props) {
  return (
    <a
      href={href}
      onClick={onNavigate ? (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); onNavigate(); } : undefined}
      className={cx("tap duration-fast block w-66 shrink-0 snap-start rounded-lg border border-border bg-surface p-2 text-text", className)}
    >
      <span className="relative block h-37 overflow-hidden rounded-md bg-surface-raised">
        {cover}
        <span className="absolute left-2 top-2 flex h-6 items-center rounded-full bg-bg/60 px-2 text-caption text-text">{PILL[status]}</span>
      </span>
      <span className="block px-1.5 pb-1 pt-2.5">
        <span className="block text-headline">{title}</span>
        <span className="mt-0.5 block text-subhead text-text-secondary">{meta}</span>
        {voucher && (
          <span className="mt-2.5 flex items-center gap-1.5 text-subhead text-text">
            <Avatar id={voucher.id} name={voucher.name} src={voucher.photo ?? null} size={20} />
            {firstName(voucher.name)} vouches
            <span className="text-accent"><VouchIcon size={14} strokeWidth={2.2} /></span>
          </span>
        )}
      </span>
    </a>
  );
}

// Circuit v5 logo. The official mark, unchanged: emerald arc, two end nodes, centre node.
import { useId } from "react";

export function CircuitMark({ height = 24, label = "Circuit" }: { height?: number; label?: string }) {
  const id = useId().replace(/:/g, "");
  const width = Math.round((height * 88) / 62);
  return (
    <svg width={width} height={height} viewBox="6 22 88 62" role="img" aria-label={label}>
      <defs>
        <mask id={`m${id}`} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
          <rect x="0" y="0" width="100" height="100" fill="#fff" />
          <circle cx="20" cy="68" r="11" fill="#000" />
          <circle cx="80" cy="68" r="11" fill="#000" />
          <circle cx="50" cy="39.5" r="8" fill="#000" />
        </mask>
      </defs>
      <path d="M20 68 C20 30, 80 30, 80 68" fill="none" stroke="#2FBF8A" strokeWidth="7" strokeLinecap="round" mask={`url(#m${id})`} />
      <circle cx="20" cy="68" r="7" fill="#2FBF8A" />
      <circle cx="80" cy="68" r="7" fill="#2FBF8A" />
      <circle cx="50" cy="39.5" r="4" fill="#ECEDEF" />
    </svg>
  );
}

export function CircuitLockup({ height = 22 }: { height?: number }) {
  return (
    <span className="flex items-center gap-2">
      <CircuitMark height={height} />
      <span className="text-[20px] font-semibold leading-none tracking-[-0.03em] text-text">circuit</span>
    </span>
  );
}

/** Use when Circuit appears as a person: event host, Node the bot. */
export function CircuitTile({ size = 44 }: { size?: number }) {
  return (
    <span className="flex items-center justify-center" style={{ width: size, height: size, borderRadius: Math.round(size * 0.27), background: "var(--palette-emerald-800)" }}>
      <CircuitMark height={Math.round(size * 0.42)} />
    </span>
  );
}

"use client";

import * as Icons from "@circuit/ui/v5";
import { Avatar, CircuitLockup, CircuitMark, CircuitTile, IconButton, PlusIcon, TabBar } from "@circuit/ui/v5";
import { useState } from "react";
import { useUiV2 } from "@/lib/uiV2";
import { V5_TABS } from "./tabs";

/** /design, v5 foundations: the kit's colours, type scale, icons and logo (design-kit/README.md). Shown only under ui_v2 (?ui=v2 in preview). */
const SWATCHES = [
  { name: "bg", cls: "bg-bg" },
  { name: "surface", cls: "bg-surface" },
  { name: "surface-raised", cls: "bg-surface-raised" },
  { name: "border", cls: "bg-border" },
  { name: "text", cls: "bg-text" },
  { name: "text-secondary", cls: "bg-text-secondary" },
  { name: "text-tertiary", cls: "bg-text-tertiary" },
  { name: "icon-muted", cls: "bg-icon-muted" },
  { name: "accent", cls: "bg-accent" },
  { name: "on-accent", cls: "bg-on-accent" },
  { name: "accent-soft", cls: "bg-accent-soft" },
  { name: "accent-soft-text", cls: "bg-accent-soft-text" },
  { name: "brand", cls: "bg-brand" },
  { name: "highlight", cls: "bg-highlight" },
  { name: "tint-green", cls: "bg-tint-green-bg text-tint-green-fg" },
  { name: "tint-warm", cls: "bg-tint-warm-bg text-tint-warm-fg" },
  { name: "tint-cool", cls: "bg-tint-cool-bg text-tint-cool-fg" },
];

const TYPE = [
  { name: "display", cls: "text-display" },
  { name: "title1", cls: "text-title1" },
  { name: "title2", cls: "text-title2" },
  { name: "headline", cls: "text-headline" },
  { name: "body", cls: "text-body" },
  { name: "callout", cls: "text-callout" },
  { name: "subhead", cls: "text-subhead" },
  { name: "caption", cls: "text-caption" },
];

const RADII = [
  { name: "sm", cls: "rounded-sm" },
  { name: "md", cls: "rounded-md" },
  { name: "lg", cls: "rounded-lg" },
  { name: "xl", cls: "rounded-xl" },
  { name: "full", cls: "rounded-full" },
];

const ICONS = Object.entries(Icons).filter(([name]) => name.endsWith("Icon")) as [string, (p: { size?: number }) => React.ReactElement][];

export function V5Foundations() {
  const v5 = useUiV2();
  const [tab, setTab] = useState("home");
  if (!v5) {
    return (
      <section aria-label="v5 foundations" className="px-4 py-8 lg:px-8">
        <h2 className="t-title2">v5 foundations</h2>
        <p className="t-body mt-2 text-text-muted">The kit styles apply only under ui_v2. Open this page with ?ui=v2 to see them.</p>
      </section>
    );
  }
  return (
    <section aria-label="v5 foundations" className="flex flex-col gap-8 bg-bg px-4 py-8 text-text lg:px-8">
      <h2 className="text-title1">v5 foundations</h2>

      <div className="flex flex-col gap-3">
        <h3 className="text-headline">Colour</h3>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SWATCHES.map((s) => (
            <li key={s.name} className="flex flex-col gap-2">
              <span className={`flex h-12 items-center justify-center rounded-md border border-border text-caption ${s.cls}`}>{s.name.startsWith("tint") ? "Aa" : ""}</span>
              <span className="text-caption text-text-secondary">{s.name}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-headline">Type</h3>
        {TYPE.map((t) => (
          <p key={t.name} className={`${t.cls} text-text`}>{t.name} · Warm intros, not cold messages</p>
        ))}
        <p className="font-mono text-body tracking-widest text-text-secondary">CIRCUIT-1234 · Geist Mono</p>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-headline">Radius</h3>
        <ul className="flex flex-wrap gap-4">
          {RADII.map((r) => (
            <li key={r.name} className="flex flex-col items-center gap-2">
              <span className={`size-12 border border-border bg-surface ${r.cls}`} />
              <span className="text-caption text-text-secondary">{r.name}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-headline">Motion</h3>
        <button type="button" className="tap duration-fast ease-circuit h-12 self-start rounded-md bg-accent px-6 text-headline text-on-accent">Press me</button>
        <p className="text-subhead text-text-secondary">175ms press, 410ms entering, cubic-bezier(.25,1,.5,1). Only transform and opacity move.</p>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-headline">Icons</h3>
        <ul aria-label="Icons" className="grid grid-cols-4 gap-4 sm:grid-cols-8">
          {ICONS.map(([name, Icon]) => (
            <li key={name} className="flex flex-col items-center gap-2 text-text">
              <Icon size={24} />
              <span className="text-caption text-text-tertiary">{name.replace(/Icon$/, "")}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-headline">Shell</h3>
        <div className="flex flex-wrap items-center gap-3">
          <IconButton label="New build log" onClick={() => {}}><PlusIcon size={22} /></IconButton>
          <IconButton label="Notifications, unread" dot onClick={() => {}}><PlusIcon size={22} /></IconButton>
          {([28, 32, 36, 44, 64, 80] as const).map((n) => <Avatar key={n} id={n} name="Riya Sharma" size={n} />)}
        </div>
        <div className="overflow-hidden rounded-lg border border-border">
          <TabBar inline label="Tab bar demo" tabs={V5_TABS.map((t) => ({ ...t, badge: t.id === "intros" ? 3 : t.id === "inbox" ? 12 : undefined }))} active={tab} onSelect={setTab} />
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-headline">Logo</h3>
        <div className="flex flex-wrap items-center gap-6">
          <CircuitLockup />
          <CircuitMark />
          <CircuitTile />
        </div>
      </div>
    </section>
  );
}

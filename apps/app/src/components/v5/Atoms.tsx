"use client";

import {
  Avatar, AvatarStack, BottomBar, Button, Chip, CodeField, Field, GroupedList, HeartIcon, IntroIcon, InviteCard, PlusIcon, Post, PostAction, ReplyIcon, Row, RowChevron, SearchIcon,
  SegmentedControl, Sheet, SettingsIcon, StartupLogo, Stepper, Switch, Tag, TextArea, type AvatarSize,
} from "@circuit/ui/v5";
import { useState } from "react";
import { useUiV2 } from "@/lib/uiV2";

/** /design, v5 atoms: every component in every state (design-kit/COMPONENTS.md). Shown only under ui_v2. Names and numbers are neutral samples. */
const LOGO = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="seagreen"/><circle cx="32" cy="32" r="14" fill="white"/></svg>')}`;
const PEOPLE = [{ id: 1, name: "Sample One" }, { id: 2, name: "Sample Two" }, { id: 3, name: "Sample Three" }];

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <h3 className="text-headline">{title}</h3>
      {children}
    </section>
  );
}
const Row2 = ({ children }: { children: React.ReactNode }) => <div className="flex flex-wrap items-center gap-3">{children}</div>;

function StepperDemo({ label, initial, min, max }: { label: string; initial: number; min: number; max: number }) {
  const [n, setN] = useState(initial);
  return <Stepper label={label} value={n} min={min} max={max} onChange={setN} />;
}

export function V5Atoms() {
  const v5 = useUiV2();
  const [chips, setChips] = useState({ a: false, b: true });
  const [sw, setSw] = useState({ a: true, b: false });
  const [seg, setSeg] = useState("today");
  const [sheet, setSheet] = useState(false);
  const [liked, setLiked] = useState(false);
  if (!v5) return null;
  return (
    <section aria-label="v5 atoms" className="flex flex-col gap-8 bg-bg px-4 py-8 text-text lg:px-8">
      <h2 className="text-title1">v5 atoms</h2>

      <Block title="Button">
        {(["primary", "secondary", "ghost"] as const).map((v) => (
          <Row2 key={v}>
            <Button variant={v}>Default {v}</Button>
            <Button variant={v} size="small">Small {v}</Button>
            <Button variant={v} disabled>Disabled</Button>
            <Button variant={v} icon={<PlusIcon size={20} />}>With icon</Button>
          </Row2>
        ))}
        <div className="max-w-sm"><Button disabled reason="Add a note first, so they know why you are asking.">Ask for an intro</Button></div>
      </Block>

      <Block title="Chip and Tag">
        <Row2>
          <Chip label="Marketing" selected={chips.a} onToggle={(a) => setChips({ ...chips, a })} />
          <Chip label="Fundraising" selected={chips.b} onToggle={(b) => setChips({ ...chips, b })} />
        </Row2>
        <Row2><Tag>Listed</Tag><Tag tone="accent">Hiring 2</Tag><Tag tone="highlight">Mon 7 PM</Tag></Row2>
      </Block>

      <Block title="Avatar and stack">
        <Row2>{([20, 28, 32, 36, 44, 64, 80] as AvatarSize[]).map((n) => <Avatar key={n} id={n} name="Sample Person" size={n} />)}</Row2>
        <Row2><Avatar id={9} name="Sample Person" src={LOGO} size={44} /></Row2>
        <AvatarStack people={PEOPLE} label="Sample One and Sample Two are going" />
      </Block>

      <Block title="Startup logo">
        <Row2>
          {([28, 36, 40, 44, 64] as const).map((n) => <StartupLogo key={n} id={n} name="Sample startup" size={n} />)}
          <StartupLogo id={5} name="Sample startup" src={LOGO} size={64} />
          <StartupLogo id={6} name="Broken logo" src="/no-such-logo.png" size={64} />
        </Row2>
      </Block>

      <Block title="Grouped list">
        <GroupedList header="Rows" flush className="max-w-md">
          <Row icon={<SettingsIcon size={22} />} title="Opens something" subtitle="With a subtitle" trailing={<RowChevron />} onClick={() => {}} />
          <Row title="A tag on the right" trailing={<Tag tone="accent">New</Tag>} />
          <Row title="Allow intro requests" subtitle="People you know can introduce you" trailing={<Switch label="Allow intro requests" checked={sw.a} onChange={(a) => setSw({ ...sw, a })} />} />
          <Row title="Max requests per week" subtitle="Protects your time" trailing={<StepperDemo label="Max requests per week" initial={3} min={0} max={10} />} />
        </GroupedList>
      </Block>

      <Block title="Switch">
        <Row2>
          <Switch label="Switch on" checked={sw.a} onChange={(a) => setSw({ ...sw, a })} />
          <Switch label="Switch off" checked={sw.b} onChange={(b) => setSw({ ...sw, b })} />
          <Switch label="Switch disabled" checked disabled onChange={() => {}} />
        </Row2>
      </Block>

      <Block title="Stepper">
        <Row2>
          <StepperDemo label="At the minimum" initial={0} min={0} max={10} />
          <StepperDemo label="In the middle" initial={3} min={0} max={10} />
          <StepperDemo label="At the maximum" initial={10} min={0} max={10} />
        </Row2>
      </Block>

      <Block title="Fields">
        <div className="flex max-w-md flex-col gap-4">
          <Field label="Name" placeholder="Your name" />
          <Field label="Filled" defaultValue="Sample value" />
          <Field label="With an error" defaultValue="nope" error="That does not look right." />
          <Field label="Disabled" defaultValue="Locked" disabled />
          <TextArea label="Your note" defaultValue="A few lines of text." hint="Only they see this first." />
          <CodeField label="Invite code" defaultValue="X924RPMJ" hint="2 more characters" />
        </div>
      </Block>

      <Block title="Segmented control">
        <SegmentedControl label="Intro status" value={seg} onChange={setSeg} items={[{ id: "today", label: "Today" }, { id: "sent", label: "Sent" }, { id: "connected", label: "Connected" }]} className="max-w-md" />
        <p className="text-subhead text-text-secondary">Selected: {seg}</p>
      </Block>

      <Block title="Sheet and bottom bar">
        <Row2><Button variant="secondary" onClick={() => setSheet(true)}>Open sheet</Button></Row2>
        <Sheet open={sheet} onClose={() => setSheet(false)} title="Ask for an intro">
          <TextArea label="Your note" className="mt-4" />
          <BottomBar flat note="They see your note first.">
            <Button className="w-full" onClick={() => setSheet(false)}>Send</Button>
          </BottomBar>
        </Sheet>
        <div className="max-w-md overflow-hidden rounded-md border border-border">
          <BottomBar note="Only the person who vouches sees this first."><Button className="w-full">Request intro</Button></BottomBar>
        </div>
      </Block>

      <Block title="Invite card">
        <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto">
          <InviteCard href="/design" status="new" title="Coffee with a mentor" meta="Backend mentor · 4 km" voucher={{ id: 1, name: "Sample One" }} />
          <InviteCard href="/design" status="waiting" title="Meet a founder" meta="Agritech founder · 6 km" voucher={{ id: 2, name: "Sample Two" }} />
          <InviteCard href="/design" status="requested" title="A call" meta="Growth lead · 11 km" />
          <InviteCard href="/design" status="connected" title="Already connected" meta="Designer · 2 km" voucher={{ id: 3, name: "Sample Three" }} />
        </div>
      </Block>

      <Block title="Post">
        <div className="max-w-md">
          <Post
            author={{ id: 1, name: "Sample One" }}
            vouched
            meta="Founder, Sample startup · 2h"
            attachment={<div className="rounded-md border border-border p-3 text-subhead">An attachment slot</div>}
            actions={<><PostAction label="Helpful" icon={<HeartIcon size={20} />} active={liked} onClick={() => setLiked(!liked)} /><PostAction label="Intro me" icon={<IntroIcon size={20} />} onClick={() => {}} /><PostAction label="Let's talk" icon={<ReplyIcon size={20} />} onClick={() => {}} /></>}
          >
            A short build log, written by the member.
          </Post>
          <Post author={{ id: 2, name: "pip" }} bot meta="News · 1h"><span className="inline-flex items-center gap-1"><SearchIcon size={14} />A headline from a source</span></Post>
        </div>
      </Block>
    </section>
  );
}

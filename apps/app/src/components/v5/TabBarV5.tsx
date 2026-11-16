"use client";

import { TabBar } from "@circuit/ui/v5";
import { useInboxUnread, useIntrosWaiting } from "@/data";
import { V5_TABS } from "./tabs";

/** The v5 bottom bar with its real badges: Intros = intros waiting for you to answer, Inbox = unread chats and requests. Nothing shows at 0. */
export function TabBarV5({ active, onSelect }: { active: string | null; onSelect: (id: string) => void }) {
  const waiting = useIntrosWaiting();
  const unread = useInboxUnread().total;
  const badges: Record<string, number> = { intros: waiting, inbox: unread };
  return <TabBar tabs={V5_TABS.map((t) => ({ ...t, badge: badges[t.id] }))} active={active} onSelect={onSelect} />;
}

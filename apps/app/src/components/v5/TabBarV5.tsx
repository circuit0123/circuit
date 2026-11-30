"use client";

import { TabBar } from "@circuit/ui/v5";
import { useInboxUnread, useIntrosNew } from "@/data";
import { V5_TABS } from "./tabs";

/** The v5 bottom bar with its real badges: Intros = suggestions not answered yet plus intros waiting for your answer, Inbox = unread chats and requests. Nothing shows at 0. */
export function TabBarV5({ active, onSelect }: { active: string | null; onSelect: (id: string) => void }) {
  const fresh = useIntrosNew();
  const unread = useInboxUnread().total;
  const badges: Record<string, number> = { intros: fresh, inbox: unread };
  return <TabBar tabs={V5_TABS.map((t) => ({ ...t, badge: badges[t.id] }))} active={active} onSelect={onSelect} />;
}

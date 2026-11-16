"use client";

import { BackButton, BellIcon, IconButton, NavHeader, SettingsIcon } from "@circuit/ui/v5";
import { useRouter } from "next/navigation";
import { settingsHref, useUnreadCount } from "@/data";
import { goBack } from "../jobs/JobScreen";

/** Profile is a pushed screen under v5 (Profile.dc.html): Back to Home on the left, Settings and, for unread news, the bell on the right. */
export function ProfileHeader() {
  const router = useRouter();
  const unread = useUnreadCount().data ?? 0;
  return (
    <NavHeader
      leading={<BackButton to="Home" href="/" onNavigate={() => goBack(router, "/")} />}
      trailing={
        <>
          <IconButton label={unread > 0 ? "Notifications, unread" : "Notifications"} dot={unread > 0} href="/notifications" onNavigate={() => router.push("/notifications")}><BellIcon size={22} /></IconButton>
          <IconButton label="Settings" href={settingsHref()} onNavigate={() => router.push(settingsHref())}><SettingsIcon size={22} /></IconButton>
        </>
      }
    />
  );
}

"use client";

import { Avatar, CircuitLockup, IconButton, NavHeader, PlusIcon } from "@circuit/ui/v5";
import { useRouter } from "next/navigation";
import { composeHref, useFeatures, useMe, useUnreadCount } from "@/data";

/**
 * The header of the tab screens (Home.dc.html): the Circuit lockup, `+` for a new build log (only while Pulse is on) and your avatar, which
 * opens Profile. Unread notifications show as the dot on the avatar; the bell itself is on Profile.
 */
export function HomeHeader() {
  const router = useRouter();
  const me = useMe().data;
  const features = useFeatures();
  const unread = useUnreadCount().data ?? 0;
  const compose = features.on("pulse") ? composeHref : null;
  return (
    <NavHeader
      leading={<CircuitLockup />}
      trailing={
        <>
          {compose && <IconButton label="New build log" href={compose} onNavigate={() => router.push(compose)}><PlusIcon size={22} /></IconButton>}
          <a
            href="/profile"
            aria-label={unread > 0 ? "Profile, unread notifications" : "Profile"}
            onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); router.push("/profile"); }}
            className="tap duration-fast relative flex size-11 items-center justify-center"
          >
            <Avatar id={me?.id ?? 0} name={me?.name ?? ""} src={me?.photo ?? null} size={32} />
            {unread > 0 && <span aria-hidden className="absolute right-1.5 top-1.5 size-2 rounded-full bg-accent ring-2 ring-bg" />}
          </a>
        </>
      }
    />
  );
}

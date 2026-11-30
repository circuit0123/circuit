import { DiscoverIcon, HomeIcon, InboxIcon, IntroIcon, type TabV5 } from "@circuit/ui/v5";

/** v5's four tabs (COMPONENTS.md "Tab bar"). Profile is in the Home header and Circuits is a row on Profile, so neither is a tab. */
export const V5_TABS: TabV5[] = [
  { id: "home", label: "Home", href: "/", Icon: HomeIcon },
  { id: "intros", label: "Intros", href: "/intros", Icon: IntroIcon },
  { id: "discover", label: "Discover", href: "/discover", Icon: DiscoverIcon },
  { id: "inbox", label: "Inbox", href: "/inbox", Icon: InboxIcon },
];

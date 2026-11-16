import { Profile } from "@/components/profile/Profile";
import { PushedUnderV5 } from "@/components/v5/PushedUnderV5";

/** The tab screens are drawn by the shell's pager so they keep their state; this route only owns the URL. Under v5 Profile is a pushed screen, so the route draws it. */
export default function Page() {
  return <PushedUnderV5><Profile /></PushedUnderV5>;
}

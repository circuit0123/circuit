import { IntrosRoute } from "@/components/v5/IntrosRoute";

/** The Intros tab (v5 only) is drawn by the shell's pager; this route owns the URL, and is the 404 screen when ui_v2 is off. */
export default function Page() {
  return <IntrosRoute />;
}

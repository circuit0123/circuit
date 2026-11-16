import { IntroMeetRoute } from "@/components/v5/IntroMeetRoute";

/** "Meet <person>" (v5 only): a pushed screen for one of today's suggestions. The normal 404 screen when ui_v2 is off. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <IntroMeetRoute id={Number(id)} />;
}

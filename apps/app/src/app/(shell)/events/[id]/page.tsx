import { EventRoute } from "@/components/v5/EventScreen";

/** An event (v5 and mock mode only until Stage 4g): the normal 404 screen everywhere else. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EventRoute id={Number(id)} />;
}

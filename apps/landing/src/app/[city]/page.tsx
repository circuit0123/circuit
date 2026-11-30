import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CityMap } from "@/components/v5/CityMap";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Waitlist } from "@/components/Waitlist";
import { JOIN_LIVE, PILOT_CITY, PILOT_SLUG, WAITLIST_MODE } from "@/lib/env";
import { UI_V2_MODE } from "@/lib/uiV2";

// The pilot city's public startup map (design-kit MapWeb). It exists only when a pilot city is set and ui_v2 is not off; the one slug is built
// at deploy time from NEXT_PUBLIC_PILOT_CITY, so no city name is in the code. With ui_v2 `preview` it is hidden from search engines and the sitemap.
export const dynamicParams = false;

/** A static export must build at least one route, so with the page off a placeholder is built whose page answers "not found" (see below). */
const ON = !!PILOT_SLUG && UI_V2_MODE !== "off";
export function generateStaticParams() {
  return [{ city: ON ? PILOT_SLUG : "city-map-off" }];
}

export async function generateMetadata(): Promise<Metadata> {
  const title = `${PILOT_CITY} startup map`;
  const description = `Every startup on Circuit in ${PILOT_CITY}, on a map. Ask someone you both know for an introduction.`;
  const url = `/${PILOT_SLUG}/`;
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: UI_V2_MODE === "preview" ? { index: false, follow: false } : undefined,
    openGraph: { type: "website", siteName: "Circuit", locale: "en_IN", url, title, description, images: [{ url: "/og.png", width: 1200, height: 630, alt: "Circuit" }] },
    twitter: { card: "summary_large_image", title, description, images: ["/og.png"] },
  };
}

export default async function Page({ params }: { params: Promise<{ city: string }> }) {
  const { city } = await params;
  if (!ON || city !== PILOT_SLUG) notFound();
  // Without a /join screen to go to, the buttons open the waitlist form on this page, so it has to be here too.
  const formOnPage = !WAITLIST_MODE && !JOIN_LIVE;
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: 'document.documentElement.dataset.ui="v2"' }} />
      <div className="bg-bg text-text">
        <Header />
        <main id="main">
          <CityMap city={PILOT_CITY} />
          {formOnPage && <Waitlist src={`landing-${PILOT_SLUG}`} />}
        </main>
        <Footer />
      </div>
    </>
  );
}

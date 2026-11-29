import type { Metadata } from "next";
import { getSiteContent } from "@/lib/content";
import { EventsList } from "@/components/EventsList";
import { SiteImage } from "@/components/SiteImage";
import { RelatedLinks } from "@/components/RelatedLinks";

export const metadata: Metadata = {
  title: "Veranstaltungen & Events",
  description:
    "Events, Dinner-Shows und Veranstaltungen im Alter Krug Kallinchen am Motzener See — Tickets direkt online sichern.",
};

export default async function EventsPage() {
  const content = await getSiteContent();

  if (!content) {
    return <div className="site-container py-16">Laden der Inhalte fehlgeschlagen.</div>;
  }

  const { events_page } = content;

  return (
    <main className="min-h-screen">
      <section className="section-space pb-8">
        <div className="site-container text-center">
          <p className="section-label">Veranstaltungen</p>
          <h1 className="section-title mt-3">{events_page.title}</h1>
          <p className="section-lead mx-auto">{events_page.intro}</p>
        </div>
      </section>

      <section className="pb-14 md:pb-20">
        <EventsList fallbackEvents={events_page.events} />
      </section>

      {events_page.gallery && events_page.gallery.length > 0 && (
        <section className="section-space defer-render bg-[#f7efe2]/60">
          <div className="site-container">
            <h2 className="section-title text-center">Impressionen</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {events_page.gallery.map((img: string, idx: number) => (
                <div key={img + idx} className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/60 shadow-md">
                  <SiteImage
                    src={img}
                    alt={`Impression einer Veranstaltung im Alter Krug Kallinchen ${idx + 1}`}
                    fill
                    loading="lazy"
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <RelatedLinks
        title="Mehr vom Alten Krug entdecken"
        links={[
          { href: "/hotel/", label: "Bei uns übernachten" },
          { href: "/restaurant/", label: "Unser Restaurant" },
          { href: "/faq/", label: "Häufige Fragen" },
          { href: "/blog/", label: "Blog" },
        ]}
      />
    </main>
  );
}

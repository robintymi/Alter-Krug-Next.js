import type { Metadata } from "next";
import { SiteImage } from "@/components/SiteImage";
import Link from "next/link";
import { ArrowLeft, Calendar, Clock, Euro } from "lucide-react";
import { notFound } from "next/navigation";
import { getEvents, getEventBySlug } from "@/lib/content";
import { BookingForm } from "@/components/BookingForm";
import { buildEventJsonLd, buildBreadcrumbJsonLd } from "@/lib/structured-data";
import { RelatedLinks } from "@/components/RelatedLinks";

export const dynamicParams = false;

export async function generateStaticParams() {
  const events = await getEvents();
  return events.map((e) => ({ slug: e.id }));
}

interface EventPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateMetadata({ params }: EventPageProps): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEventBySlug(slug);

  if (!event) return {};

  const description = event.description
    ? event.description.slice(0, 155).trim() + (event.description.length > 155 ? "…" : "")
    : `${event.title} im Alter Krug Kallinchen am Motzener See — ${event.date}${event.time ? `, ${event.time}` : ""}.`;

  return {
    title: event.title,
    description,
  };
}

export default async function EventDetailPage({ params }: EventPageProps) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);

  if (!event) {
    notFound();
  }

  const bookingEnabled = !!(event.priceInCents && event.maxSeats);

  return (
    <main className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildEventJsonLd(event)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildBreadcrumbJsonLd([
              { name: "Startseite", path: "/" },
              { name: "Veranstaltungen", path: "/events/" },
              { name: event.title, path: `/events/${event.id}/` },
            ])
          ),
        }}
      />
      <section className="pt-8">
        <div className="site-container">
          <Link href="/events" prefetch={false} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary">
            <ArrowLeft className="h-4 w-4" />
            Zurück zur Übersicht
          </Link>
        </div>
      </section>

      <article className="section-space pt-5">
        <div className="site-container">
          <div className="overflow-hidden rounded-[2rem] border border-white/60 bg-white/82 shadow-[0_18px_52px_-34px_rgba(20,12,6,0.55)]">
            <div className="relative aspect-[16/9] bg-gray-100">
              {event.image ? (
                <SiteImage src={event.image} alt={event.title} fill priority sizes="100vw" className="object-contain" />
              ) : (
                <div className="absolute inset-0 bg-muted" />
              )}
            </div>

            <div className="p-6 md:p-10">
              <div className="mb-6 flex flex-wrap gap-4 rounded-2xl border border-primary/10 bg-primary/5 p-4 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary" />
                  {event.date}
                </span>
                {event.time && (
                  <span className="inline-flex items-center gap-2">
                    <Clock className="h-4 w-4 text-primary" />
                    {event.time}
                  </span>
                )}
                <span className="inline-flex items-center gap-2">
                  <Euro className="h-4 w-4 text-primary" />
                  {event.price}
                </span>
              </div>

              <h1 className="font-serif text-4xl md:text-6xl">{event.title}</h1>
              <p className="mt-6 whitespace-pre-line text-sm leading-relaxed text-muted-foreground md:text-base">{event.description}</p>

              {event.website && (
                <div className="mt-6">
                  <a href={event.website} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sm text-primary hover:underline">
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                    Zur Website der Veranstaltung
                  </a>
                </div>
              )}

              {event.flyerPdf && (
                <div className="mt-4">
                  <a href={event.flyerPdf} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sm text-primary hover:underline">
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    PDF herunterladen
                  </a>
                </div>
              )}

              {bookingEnabled && (
                <div className="mt-9 border-t border-primary/10 pt-6">
                  <BookingForm
                    eventId={event.id}
                    eventTitle={event.title}
                    priceInCents={event.priceInCents!}
                    maxSeats={event.maxSeats!}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </article>

      <RelatedLinks
        title="Mehr vom Alten Krug entdecken"
        links={[
          { href: "/hotel/", label: "Bei uns übernachten" },
          { href: "/speisekarte/", label: "Unsere Speisekarte" },
          { href: "/events/", label: "Weitere Veranstaltungen" },
          { href: "/faq/", label: "Häufige Fragen" },
        ]}
      />
    </main>
  );
}





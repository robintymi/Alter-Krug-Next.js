import { SiteImage } from "@/components/SiteImage";
import Link from "next/link";
import { ArrowLeft, Calendar, Clock, Euro } from "lucide-react";
import { notFound } from "next/navigation";
import { getEvents, getEventBySlug } from "@/lib/content";
import { BookingForm } from "@/components/BookingForm";
import { AvailableSeatsDisplay } from "@/components/AvailableSeatsDisplay";
import type { Metadata } from "next";

export async function generateMetadata({ params }: EventPageProps): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  return { title: event ? `${event.title} | Alter Krug Kallinchen` : "Veranstaltung | Alter Krug Kallinchen", alternates: { canonical: `/events/${slug}/` } };
}

function eventJsonLd(event: Awaited<ReturnType<typeof getEventBySlug>>) {
  if (!event) return null;
  const m = event.date.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (!m) return null;
  const [, d, mo, y] = m;
  const t = event.time.match(/(\d{1,2})[:.](\d{2})/);
  const start = `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}${t ? `T${t[1].padStart(2, "0")}:${t[2]}:00+01:00` : ""}`;
  const price = event.priceInCents ? event.priceInCents / 100 : parseFloat(event.price.replace(/[^0-9,]/g, "").replace(",", "."));
  return {
    "@context": "https://schema.org", "@type": "Event", name: event.title,
    startDate: start, endDate: start,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: { "@type": "Place", name: "Hotel & Restaurant Alter Krug Kallinchen", address: { "@type": "PostalAddress", streetAddress: "Hauptstraße 15", postalCode: "15806", addressLocality: "Zossen OT Kallinchen", addressCountry: "DE" } },
    organizer: { "@type": "Organization", name: "Hotel & Restaurant Alter Krug Kallinchen", url: "https://alter-krug-kallinchen.de" },
    description: event.description.slice(0, 500),
    ...(event.image ? { image: event.image.startsWith("http") ? event.image : `https://alter-krug-kallinchen.de${event.image}` } : {}),
    ...(Number.isFinite(price) && price > 0 ? { offers: { "@type": "Offer", url: `https://alter-krug-kallinchen.de/events/${event.id}/`, price: price.toFixed(2), priceCurrency: "EUR", availability: "https://schema.org/InStock", validFrom: new Date().toISOString().slice(0, 10) } } : {}),
  };
}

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

export default async function EventDetailPage({ params }: EventPageProps) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);

  if (!event) {
    notFound();
  }

  const jsonLd = eventJsonLd(event);
  const bookingEnabled = !!(event.priceInCents && event.maxSeats);

  return (
    <main className="min-h-screen">
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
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
                {bookingEnabled && (
                  <AvailableSeatsDisplay eventId={event.id} maxSeats={event.maxSeats!} />
                )}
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
    </main>
  );
}





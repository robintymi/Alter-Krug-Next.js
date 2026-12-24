import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Hotel am Motzener See | Alter Krug Kallinchen",
  description: "Hotel in Kallinchen am Motzener See: Zimmer mit Frühstück inklusive, kostenlose Parkplätze, Hunde willkommen (15 €/Nacht). Check-in ab 14 Uhr. Jetzt Zimmer buchen.",
  alternates: { canonical: "/hotel/" },
  openGraph: { title: "Hotel am Motzener See | Alter Krug Kallinchen", description: "Hotel in Kallinchen am Motzener See: Zimmer mit Frühstück inklusive, kostenlose Parkplätze, Hunde willkommen (15 €/Nacht). Check-in ab 14 Uhr. Jetzt Zimmer buchen.", url: "/hotel/", type: "website", locale: "de_DE" },
};

const schema = {
  "@context": "https://schema.org",
  "@type": "Hotel",
  name: "Hotel Alter Krug Kallinchen",
  url: "https://alter-krug-kallinchen.de/hotel/",
  telephone: "+49 33769 8980",
  email: "info@alter-krug-kallinchen.de",
  checkinTime: "14:00",
  checkoutTime: "11:00",
  petsAllowed: true,
  amenityFeature: [
    { "@type": "LocationFeatureSpecification", name: "Frühstück im Zimmerpreis enthalten" },
    { "@type": "LocationFeatureSpecification", name: "Kostenlose Parkplätze direkt am Haus" },
    { "@type": "LocationFeatureSpecification", name: "Hunde willkommen, 15 EUR pro Nacht" }
  ],
  address: { "@type": "PostalAddress", streetAddress: "Hauptstraße 15", postalCode: "15806", addressLocality: "Zossen OT Kallinchen", addressCountry: "DE" }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      {children}
    </>
  );
}

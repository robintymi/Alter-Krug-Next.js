import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Restaurant Kallinchen | Alter Krug am Motzener See",
  description: "Restaurant in Kallinchen bei Zossen: regionale Küche im Alter Krug am Motzener See. Täglich 12–21 Uhr geöffnet, Küche bis 20 Uhr. Speisekarte ansehen und Tisch reservieren: 033769 8980.",
  alternates: { canonical: "/restaurant/" },
  openGraph: { title: "Restaurant Kallinchen | Alter Krug am Motzener See", description: "Restaurant in Kallinchen bei Zossen: regionale Küche im Alter Krug am Motzener See. Täglich 12–21 Uhr geöffnet, Küche bis 20 Uhr. Speisekarte ansehen und Tisch reservieren: 033769 8980.", url: "/restaurant/", type: "website", locale: "de_DE" },
};

const schema = {
  "@context": "https://schema.org",
  "@type": "Restaurant",
  name: "Restaurant Alter Krug Kallinchen",
  url: "https://alter-krug-kallinchen.de/restaurant/",
  telephone: "+49 33769 8980",
  email: "info@alter-krug-kallinchen.de",
  servesCuisine: "Regionale Küche",
  hasMenu: "https://alter-krug-kallinchen.de/speisekarte/",
  acceptsReservations: "True",
  openingHoursSpecification: { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"], opens: "12:00", closes: "21:00" },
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

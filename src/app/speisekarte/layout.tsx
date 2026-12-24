import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Speisekarte | Restaurant Alter Krug Kallinchen",
  description: "Speisekarte des Restaurants Alter Krug Kallinchen am Motzener See. Täglich 12–21 Uhr geöffnet, Küchenschluss 20 Uhr. Tisch reservieren: 033769 8980.",
  alternates: { canonical: "/speisekarte/" },
  openGraph: { title: "Speisekarte | Restaurant Alter Krug Kallinchen", description: "Speisekarte des Restaurants Alter Krug Kallinchen am Motzener See. Täglich 12–21 Uhr geöffnet, Küchenschluss 20 Uhr. Tisch reservieren: 033769 8980.", url: "/speisekarte/", type: "website", locale: "de_DE" },
};

const schema = {
  "@context": "https://schema.org",
  "@type": "Menu",
  name: "Speisekarte Alter Krug Kallinchen",
  url: "https://alter-krug-kallinchen.de/speisekarte/",
  inLanguage: "de-DE",
  provider: { "@type": "Restaurant", name: "Restaurant Alter Krug Kallinchen", url: "https://alter-krug-kallinchen.de/restaurant/", telephone: "+49 33769 8980" }
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      {children}
    </>
  );
}

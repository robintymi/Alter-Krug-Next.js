import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Kontakt & Öffnungszeiten | Alter Krug Kallinchen",
  description: "Alter Krug Kallinchen, Hauptstraße 15, 15806 Zossen. Telefon 033769 8980, täglich 12–21 Uhr geöffnet, Küche bis 20 Uhr. Kontakt und Anfahrt.",
  alternates: { canonical: "/kontakt/" },
  openGraph: { title: "Kontakt & Öffnungszeiten | Alter Krug Kallinchen", description: "Alter Krug Kallinchen, Hauptstraße 15, 15806 Zossen. Telefon 033769 8980, täglich 12–21 Uhr geöffnet, Küche bis 20 Uhr. Kontakt und Anfahrt.", url: "/kontakt/", type: "website", locale: "de_DE" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

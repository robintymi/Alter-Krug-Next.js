import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Veranstaltungen & Dinner-Events | Alter Krug Kallinchen",
  description: "Aktuelle Veranstaltungen und Dinner-Events im Alter Krug Kallinchen mit Terminen und Online-Ticketbuchung. Fragen? 033769 8980.",
  alternates: { canonical: "/events/" },
  openGraph: { title: "Veranstaltungen & Dinner-Events | Alter Krug Kallinchen", description: "Aktuelle Veranstaltungen und Dinner-Events im Alter Krug Kallinchen mit Terminen und Online-Ticketbuchung. Fragen? 033769 8980.", url: "/events/", type: "website", locale: "de_DE" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

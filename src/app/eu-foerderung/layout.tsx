import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "EU-Förderung | Alter Krug Kallinchen",
  alternates: { canonical: "/eu-foerderung/" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

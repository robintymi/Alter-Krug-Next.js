import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AGB | Alter Krug Kallinchen",
  alternates: { canonical: "/agb/" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

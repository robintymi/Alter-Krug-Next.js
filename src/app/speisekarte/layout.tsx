import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Speisekarte | Alter Krug Kallinchen",
  alternates: { canonical: "/speisekarte/" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

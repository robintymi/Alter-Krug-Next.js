import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Büffet & Catering | Alter Krug Kallinchen",
  alternates: { canonical: "/bueffet/" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

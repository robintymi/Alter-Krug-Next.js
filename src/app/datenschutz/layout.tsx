import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Datenschutz | Alter Krug Kallinchen",
  alternates: { canonical: "/datenschutz/" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

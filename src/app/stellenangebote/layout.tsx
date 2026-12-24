import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Stellenangebote | Alter Krug Kallinchen",
  alternates: { canonical: "/stellenangebote/" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

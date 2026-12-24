import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Kontakt | Alter Krug Kallinchen",
  alternates: { canonical: "/kontakt/" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

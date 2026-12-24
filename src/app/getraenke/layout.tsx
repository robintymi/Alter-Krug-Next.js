import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Getränkekarte | Alter Krug Kallinchen",
  alternates: { canonical: "/getraenke/" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

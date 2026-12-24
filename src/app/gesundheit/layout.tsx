import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Gesundheit & Wohlbefinden | Alter Krug Kallinchen",
  alternates: { canonical: "/gesundheit/" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

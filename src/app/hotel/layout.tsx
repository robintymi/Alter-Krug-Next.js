import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Hotel | Alter Krug Kallinchen",
  alternates: { canonical: "/hotel/" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

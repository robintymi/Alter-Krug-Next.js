import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Restaurant | Alter Krug Kallinchen",
  alternates: { canonical: "/restaurant/" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

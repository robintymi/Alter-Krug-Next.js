import type { Metadata } from "next";
import { getSiteContent } from "@/lib/content";
import { RelatedLinks } from "@/components/RelatedLinks";

export const metadata: Metadata = {
  title: "Kontakt",
  description:
    "Kontaktieren Sie das Hotel & Restaurant Alter Krug in Kallinchen am Motzener See — Telefon, E-Mail und Adresse.",
};

export default async function ContactPage() {
  const content = await getSiteContent();

  if (!content) {
    return <div className="site-container py-16">Laden der Inhalte fehlgeschlagen.</div>;
  }

  const { contact_page, footer } = content;

  return (
    <main className="min-h-screen">
      <section className="section-space">
        <div className="site-container max-w-3xl">
          <div className="panel p-7 text-center md:p-10">
            <h1 className="font-script text-6xl text-primary/80 md:text-7xl">{contact_page.title}</h1>
            <p className="mt-4 text-muted-foreground">{contact_page.intro}</p>

            <div className="mt-8 grid gap-5 rounded-2xl border border-primary/10 bg-white/70 p-5 text-left md:p-6">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-foreground/80">Anschrift</h2>
                <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                  {footer.address.lines.map((line: string, i: number) => (
                    <p key={line + i}>{line}</p>
                  ))}
                </div>
              </div>

              <div>
                <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-foreground/80">Kontakt</h2>
                <div className="mt-2 space-y-2 text-sm">
                  <p>
                    <a href={`tel:${footer.address.phone}`} className="text-muted-foreground hover:text-primary">
                      {footer.address.phone}
                    </a>
                  </p>
                  <p>
                    <a
                      href={`mailto:${footer.address.email}`}
                      className="inline-flex items-center gap-1 font-semibold text-primary underline decoration-primary/40 underline-offset-4 transition-colors hover:text-primary/80"
                    >
                      {footer.address.email}
                    </a>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <RelatedLinks
        title="Mehr vom Alten Krug entdecken"
        links={[
          { href: "/faq/", label: "Häufige Fragen" },
          { href: "/anfahrt/", label: "Anfahrt" },
          { href: "/hotel/", label: "Bei uns übernachten" },
        ]}
      />
    </main>
  );
}

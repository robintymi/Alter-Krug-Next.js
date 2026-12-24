import { getSiteContent } from "@/lib/content";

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
            <p className="mt-4 text-muted-foreground">{contact_page.intro} Restaurant täglich 12 bis 21 Uhr geöffnet, Küche bis 20 Uhr. Telefon: <a className="underline" href="tel:+49337698980">033769 8980</a>.</p>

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
    </main>
  );
}

import { getSiteContent } from "@/lib/content";
import { BreakfastGallery } from "@/components/BreakfastGallery";
import { SiteImage } from "@/components/SiteImage";

export default async function RestaurantPage() {
  const content = await getSiteContent();

  if (!content) {
    return <div className="site-container py-16">Laden der Inhalte fehlgeschlagen.</div>;
  }

  const { restaurant_page } = content;

  return (
    <main className="min-h-screen">
      <section className="section-space pb-8">
        <div className="site-container text-center">
          <p className="section-label">{restaurant_page.title}</p>
          <h1 className="font-script text-6xl text-primary/80 md:text-7xl">Restaurant in Kallinchen</h1>
          <p className="section-lead mx-auto">Regionale Küche am Motzener See, täglich 12 bis 21 Uhr geöffnet, Küche bis 20 Uhr.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a href="/speisekarte/" className="btn-brand">Speisekarte ansehen</a>
            <a href="tel:+49337698980" className="btn-brand">Tisch reservieren: 033769 8980</a>
          </div>
        </div>
      </section>

      <section className="pb-10 md:pb-14">
        <div className="site-container">
          <div className="overflow-hidden rounded-3xl">
            <div className="relative aspect-[16/7]">
            <SiteImage
              src={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/img/restaurant-kaminzimmer.jpg`}
              alt="Restaurant Kaminzimmer"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 1200px"
              className="object-cover"
            />
              <div className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent" />
            </div>
          </div>
        </div>
      </section>

      <section className="pb-16 md:pb-20">
        <div className="site-container grid gap-6 md:grid-cols-2">
          {restaurant_page.sections.map((section: { title: string; content: string }, idx: number) => (
            <article key={section.title + idx} className="panel p-6 md:p-8">
              <h2 className="font-serif text-3xl md:text-4xl">{section.title}</h2>
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground md:text-base">{section.content}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="pb-16 md:pb-20">
        <div className="site-container max-w-3xl">
          <h2 className="section-title text-center">Häufige Fragen zum Restaurant</h2>
          <div className="mt-8 space-y-4">
            <article className="panel p-6"><h3 className="font-serif text-2xl">Wann hat das Restaurant geöffnet?</h3><p className="mt-2 text-muted-foreground">Täglich von 12 bis 21 Uhr, Küchenschluss ist um 20 Uhr.</p></article>
            <article className="panel p-6"><h3 className="font-serif text-2xl">Wie reserviere ich einen Tisch?</h3><p className="mt-2 text-muted-foreground">Am einfachsten telefonisch unter <a className="underline" href="tel:+49337698980">033769 8980</a> oder über unsere <a className="underline" href="/kontakt/">Kontaktseite</a>.</p></article>
            <article className="panel p-6"><h3 className="font-serif text-2xl">Wo finde ich die Speisekarte?</h3><p className="mt-2 text-muted-foreground">Unsere aktuelle <a className="underline" href="/speisekarte/">Speisekarte</a> finden Sie hier auf der Website.</p></article>
          </div>
        </div>
      </section>
      <BreakfastGallery />
    </main>
  );
}

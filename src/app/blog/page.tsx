import type { Metadata } from "next";
import Link from "next/link";
import { Calendar } from "lucide-react";
import { getBlogPosts } from "@/lib/content";
import { SiteImage } from "@/components/SiteImage";
import { RelatedLinks } from "@/components/RelatedLinks";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Geschichten, Tipps und Ausflugsideen rund um den Alten Krug Kallinchen am Motzener See, Zossen und Königs Wusterhausen.",
};

export default async function BlogPage() {
  const posts = await getBlogPosts();

  return (
    <main className="min-h-screen">
      <section className="section-space pb-8 text-center">
        <div className="site-container">
          <p className="section-label">Blog</p>
          <h1 className="section-title mt-3">Geschichten vom Motzener See</h1>
          <p className="section-lead mx-auto">
            Tipps, Ausflugsideen und Neuigkeiten rund um Hotel, Restaurant und die Region.
          </p>
        </div>
      </section>

      <section className="pb-16 md:pb-20">
        <div className="site-container">
          {posts.length === 0 ? (
            <p className="text-center text-muted-foreground">
              Aktuell sind noch keine Artikel veröffentlicht — schauen Sie bald wieder vorbei.
            </p>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {posts.map((post) => (
                <Link
                  key={post.id}
                  href={`/blog/${post.id}/`}
                  prefetch={false}
                  className="group overflow-hidden rounded-3xl border border-white/60 bg-white/78 shadow-[0_18px_42px_-34px_rgba(18,10,4,0.6)] transition-all hover:-translate-y-1"
                >
                  <div className="relative aspect-[16/10] bg-gray-100">
                    {post.image ? (
                      <SiteImage
                        src={post.image}
                        alt={post.title}
                        fill
                        loading="lazy"
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-muted" />
                    )}
                  </div>
                  <div className="p-5 md:p-6">
                    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5 text-primary" />
                      {post.date}
                    </span>
                    <h2 className="mt-2 font-serif text-2xl transition-colors group-hover:text-primary">{post.title}</h2>
                    {post.excerpt && (
                      <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">{post.excerpt}</p>
                    )}
                    <p className="mt-4 border-t border-primary/10 pt-3 text-sm font-medium text-foreground/70">
                      Weiterlesen
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <RelatedLinks
        title="Mehr vom Alten Krug entdecken"
        links={[
          { href: "/hotel/", label: "Bei uns übernachten" },
          { href: "/events/", label: "Veranstaltungen" },
          { href: "/faq/", label: "Häufige Fragen" },
        ]}
      />
    </main>
  );
}

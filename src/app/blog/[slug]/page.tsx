import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Calendar } from "lucide-react";
import { notFound } from "next/navigation";
import { getBlogPosts, getBlogPostBySlug } from "@/lib/content";
import { SiteImage } from "@/components/SiteImage";
import { RelatedLinks } from "@/components/RelatedLinks";
import { buildBlogPostingJsonLd, buildBreadcrumbJsonLd } from "@/lib/structured-data";

export const dynamicParams = false;

export async function generateStaticParams() {
  const posts = await getBlogPosts();

  // output: 'export' benötigt mindestens einen statischen Pfad für eine
  // dynamische Route — ohne das würde der Build fehlschlagen, solange noch
  // kein einziger Artikel veröffentlicht ist.
  if (posts.length === 0) {
    return [{ slug: "_platzhalter" }];
  }

  return posts.map((p) => ({ slug: p.id }));
}

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);

  if (!post) return {};

  return {
    title: post.title,
    description: post.excerpt || post.title,
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);

  if (!post || post.published === false) {
    notFound();
  }

  return (
    <main className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildBlogPostingJsonLd(post)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildBreadcrumbJsonLd([
              { name: "Startseite", path: "/" },
              { name: "Blog", path: "/blog/" },
              { name: post.title, path: `/blog/${post.id}/` },
            ])
          ),
        }}
      />

      <section className="pt-8">
        <div className="site-container">
          <Link href="/blog" prefetch={false} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary">
            <ArrowLeft className="h-4 w-4" />
            Zurück zum Blog
          </Link>
        </div>
      </section>

      <article className="section-space pt-5">
        <div className="site-container max-w-3xl">
          <div className="overflow-hidden rounded-[2rem] border border-white/60 bg-white/82 shadow-[0_18px_52px_-34px_rgba(20,12,6,0.55)]">
            {post.image && (
              <div className="relative aspect-[16/9] bg-gray-100">
                <SiteImage src={post.image} alt={post.title} fill priority sizes="(max-width: 1024px) 100vw, 768px" className="object-cover" />
              </div>
            )}

            <div className="p-6 md:p-10">
              <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4 text-primary" />
                {post.date}
              </span>

              <h1 className="mt-3 font-serif text-4xl md:text-6xl">{post.title}</h1>
              <p className="mt-6 whitespace-pre-line text-sm leading-relaxed text-muted-foreground md:text-base">
                {post.content}
              </p>
            </div>
          </div>
        </div>
      </article>

      <RelatedLinks
        title="Mehr vom Alten Krug entdecken"
        links={[
          { href: "/hotel/", label: "Bei uns übernachten" },
          { href: "/events/", label: "Veranstaltungen" },
          { href: "/blog/", label: "Weitere Artikel" },
        ]}
      />
    </main>
  );
}

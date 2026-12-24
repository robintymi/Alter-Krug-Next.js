'use client'

import { useState, useEffect } from 'react'
import { SiteImage } from "@/components/SiteImage"
import { MenuCategory } from "@/data/types"

const API = process.env.NEXT_PUBLIC_API_URL || '/api'

interface MenuPageData {
  title: string
  intro: string
  categories: MenuCategory[]
}

export default function MenuPage() {
  const [menuPage, setMenuPage] = useState<MenuPageData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadMenu() {
      try {
        const res = await fetch(`${API}/content.php?key=menu_page`)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        // API gibt entweder { key, data } oder direkt das Objekt zurÃ¼ck
        const pageData = data?.data ?? data
        if (pageData?.categories) {
          setMenuPage(pageData)
        }
      } catch (err) {
        console.warn('Speisekarte konnte nicht geladen werden:', err)
      } finally {
        setLoading(false)
      }
    }
    loadMenu()
  }, [])

  if (loading) {
    return (
      <main className="min-h-screen">
        <section className="section-space pb-8 text-center">
          <div className="site-container">
            <p className="section-label">Restaurant</p>
            <h1 className="section-title mt-3">Speisekarte</h1>
            <p className="text-muted-foreground mt-6">Laden...</p>
          </div>
        </section>
      </main>
    )
  }

  if (!menuPage) {
    return (
      <main className="min-h-screen">
        <section className="section-space pb-8 text-center">
          <div className="site-container">
            <p className="section-label">Restaurant</p>
            <h1 className="section-title mt-3">Speisekarte</h1>
            <p className="text-muted-foreground mt-6">Laden der Inhalte fehlgeschlagen.</p>
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className="min-h-screen">
      <section className="section-space pb-8 text-center">
        <div className="site-container">
          <p className="section-label">Restaurant</p>
          <h1 className="section-title mt-3">{menuPage.title}</h1>
          <p className="section-lead mx-auto">{menuPage.intro} Unser <a className="underline" href="/restaurant/">Restaurant in Kallinchen</a> ist täglich 12 bis 21 Uhr geöffnet, Küche bis 20 Uhr.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a href="tel:+49337698980" className="btn-brand">Tisch reservieren: 033769 8980</a>
            <a href="/restaurant/" className="btn-brand">Zum Restaurant</a>
          </div>
        </div>
      </section>

      <section className="pb-16 md:pb-20">
        <div className="site-container max-w-5xl space-y-8">
          {menuPage.categories.map((cat: MenuCategory, idx: number) => {
            return (
              <article key={cat.name + idx} className="panel p-5 md:p-7">
                <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_220px] md:items-start">
                  <div>
                    <h2 className="font-serif text-3xl md:text-4xl">{cat.name}</h2>

                    {cat.items.length > 0 ? (
                      <div className="mt-4 space-y-3">
                        {cat.items.map((item, itemIdx: number) => (
                          <div key={item.name + itemIdx} className="flex items-start justify-between gap-4 border-b border-dotted border-primary/15 pb-2">
                            <div>
                              <p className="text-sm font-medium text-foreground md:text-base">{item.name}</p>
                              {item.description && <p className="mt-1 text-xs text-muted-foreground md:text-sm">{item.description}</p>}
                            </div>
                            <span className="whitespace-nowrap text-sm font-normal text-black/75 md:text-base">{item.price}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-4 text-sm text-muted-foreground">Noch keine EintrÃ¤ge in dieser Sektion.</p>
                    )}
                  </div>

                  <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-primary/10 bg-gradient-to-br from-[#f7ecdb] to-[#efe1cc]">
                    {cat.image ? (
                      <SiteImage
                        src={cat.image}
                        alt={cat.name}
                        fill
                        loading="lazy"
                        sizes="220px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary/50">Platzhalter</p>
                        <p className="font-script text-4xl text-foreground/50">Foto folgt</p>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}



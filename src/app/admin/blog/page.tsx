'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getBlogPosts, deleteBlogPost } from '@/lib/admin-api'
import type { BlogPost } from '@/data/types'

export default function AdminBlogPage() {
    const [posts, setPosts] = useState<BlogPost[]>([])
    const [loading, setLoading] = useState(true)

    async function loadPosts() {
        try {
            const data = await getBlogPosts()
            setPosts(data)
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => { loadPosts() }, [])

    async function handleDelete(id: string) {
        if (!confirm('Möchten Sie diesen Artikel wirklich löschen?')) return
        try {
            await deleteBlogPost(id)
            setPosts((prev) => prev.filter((p) => p.id !== id))
        } catch (err) {
            alert('Fehler beim Löschen: ' + (err as Error).message)
        }
    }

    if (loading) {
        return <div className="text-muted-foreground">Laden...</div>
    }

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Blog</h1>
                    <p className="text-muted-foreground">Verwalten Sie hier Ihre Blogartikel.</p>
                </div>
                <Button asChild>
                    <Link href="/admin/blog/new">
                        <Plus className="mr-2 h-4 w-4" />
                        Neuer Artikel
                    </Link>
                </Button>
            </div>

            <div className="grid gap-6">
                {posts.length === 0 ? (
                    <div className="rounded-lg border bg-gray-50 p-12 text-center text-muted-foreground">
                        <p>Noch keine Artikel vorhanden. Erstellen Sie den ersten.</p>
                    </div>
                ) : (
                    <div className="divide-y rounded-md border bg-white shadow-sm">
                        {posts.map((post) => (
                            <div
                                key={post.id}
                                className="flex flex-col justify-between gap-4 p-6 transition-colors hover:bg-gray-50 md:flex-row md:items-center"
                            >
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-lg font-bold">{post.title}</h3>
                                        <span className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-500">#{post.id}</span>
                                        {!post.published && (
                                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-700">Entwurf</span>
                                        )}
                                    </div>
                                    <div className="flex flex-col text-sm text-gray-500 sm:flex-row sm:gap-4">
                                        <span>{post.date}</span>
                                    </div>
                                </div>
                                <div className="flex shrink-0 items-center gap-3">
                                    <Button variant="outline" size="sm" asChild>
                                        <Link href={`/admin/blog/edit?id=${post.id}`}>Bearbeiten</Link>
                                    </Button>
                                    <Button
                                        variant="destructive"
                                        size="sm"
                                        onClick={() => handleDelete(post.id)}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                        <span className="sr-only">Löschen</span>
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

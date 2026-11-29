'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { addBlogPost, updateBlogPost } from '@/lib/admin-api'
import { BlogPost } from '@/data/types'
import { ImageUpload } from '@/components/admin/ImageUpload'

interface BlogPostFormProps {
    mode: 'create' | 'edit'
    initialData?: Partial<BlogPost>
    postId?: string
}

function slugify(text: string): string {
    return text
        .toLowerCase()
        .replace(/[äÄ]/g, 'ae').replace(/[öÖ]/g, 'oe').replace(/[üÜ]/g, 'ue').replace(/ß/g, 'ss')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
}

function todayGerman(): string {
    const d = new Date()
    return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`
}

export function BlogPostForm({ mode, initialData, postId }: BlogPostFormProps) {
    const [saving, setSaving] = useState(false)
    const [imagePath, setImagePath] = useState(initialData?.image || '')
    const [published, setPublished] = useState(initialData?.published ?? true)
    const router = useRouter()

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setSaving(true)

        const form = e.currentTarget
        const formData = new FormData(form)

        const postData: Partial<BlogPost> = {
            title: formData.get('title') as string,
            date: (formData.get('date') as string) || todayGerman(),
            excerpt: (formData.get('excerpt') as string) || '',
            content: (formData.get('content') as string) || '',
            image: imagePath || '',
            published,
        }

        try {
            if (mode === 'create') {
                const id = slugify(postData.title || 'artikel')
                await addBlogPost({ ...postData, id } as BlogPost & { id: string })
            } else if (postId) {
                await updateBlogPost(postId, postData)
            }
            router.push('/admin/blog')
        } catch (err) {
            alert('Fehler beim Speichern: ' + (err as Error).message)
            setSaving(false)
        }
    }

    return (
        <Card className="mx-auto max-w-2xl">
            <CardHeader>
                <CardTitle>{mode === 'create' ? 'Neuer Blogartikel' : 'Blogartikel bearbeiten'}</CardTitle>
            </CardHeader>
            <form onSubmit={handleSubmit}>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="title">Titel *</Label>
                        <Input id="title" name="title" required defaultValue={initialData?.title} placeholder="z.B. Hotel am See in Brandenburg: Auszeit am Motzener See" />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="date">Veröffentlichungsdatum</Label>
                        <Input id="date" name="date" defaultValue={initialData?.date || todayGerman()} placeholder="z.B. 24.04.2026" />
                    </div>

                    <ImageUpload
                        label="Titelbild"
                        value={imagePath}
                        onChange={setImagePath}
                        folder="blog"
                    />

                    <div className="space-y-2">
                        <Label htmlFor="excerpt">Kurzbeschreibung (Teaser)</Label>
                        <Textarea id="excerpt" name="excerpt" rows={2} defaultValue={initialData?.excerpt} placeholder="Erscheint in der Artikelübersicht und als Google-Vorschau..." />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="content">Artikeltext</Label>
                        <Textarea id="content" name="content" rows={14} defaultValue={initialData?.content} placeholder="Der vollständige Artikeltext. Leerzeilen erzeugen neue Absätze." />
                    </div>

                    <label className="flex items-center gap-2 text-sm">
                        <input
                            type="checkbox"
                            checked={published}
                            onChange={(e) => setPublished(e.target.checked)}
                            className="accent-primary"
                        />
                        Veröffentlicht (sichtbar auf der Website)
                    </label>
                </CardContent>
                <CardFooter className="flex justify-between">
                    <Button variant="outline" type="button" asChild>
                        <Link href="/admin/blog">Abbrechen</Link>
                    </Button>
                    <Button type="submit" disabled={saving}>
                        {saving ? 'Speichern...' : 'Speichern'}
                    </Button>
                </CardFooter>
            </form>
        </Card>
    )
}

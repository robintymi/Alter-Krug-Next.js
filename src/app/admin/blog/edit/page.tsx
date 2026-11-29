'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { BlogPostForm } from "@/components/admin/BlogPostForm"
import { getBlogPosts } from '@/lib/admin-api'
import type { BlogPost } from '@/data/types'

export default function EditBlogPostPage() {
    const searchParams = useSearchParams()
    const postId = searchParams.get('id') ?? ''
    const [post, setPost] = useState<BlogPost | null>(null)
    const [loading, setLoading] = useState(!!postId)

    useEffect(() => {
        if (!postId) return
        let cancelled = false
        getBlogPosts().then((posts) => {
            if (cancelled) return
            const found = posts.find((p) => p.id === postId)
            setPost(found ?? null)
            setLoading(false)
        })
        return () => { cancelled = true }
    }, [postId])

    if (loading) {
        return <div className="text-muted-foreground py-8 text-center">Laden...</div>
    }

    if (!post) {
        return <div className="text-red-500 py-8 text-center">Artikel nicht gefunden.</div>
    }

    return (
        <div className="max-w-2xl mx-auto py-8">
            <BlogPostForm mode="edit" initialData={post} postId={post.id} />
        </div>
    )
}

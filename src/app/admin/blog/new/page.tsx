import { BlogPostForm } from "@/components/admin/BlogPostForm"

export default function NewBlogPostPage() {
  return (
    <div className="max-w-2xl mx-auto py-8">
      <BlogPostForm mode="create" />
    </div>
  )
}

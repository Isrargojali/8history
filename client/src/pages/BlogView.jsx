import React, { useState, useEffect } from "react";
import axios from "../api/axios";
import { useParams, useNavigate } from "react-router-dom";
import { sanitizeRichHtml } from "../utils/sanitizeHtml";
import { resolveImageUrl } from "../utils/imageUrl";
import SEO from "../components/common/SEO";

const readerDate = new Intl.DateTimeFormat("en", { dateStyle: "long" });

const BlogView = () => {
  const { id } = useParams();
  const [blog, setBlog] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    async function fetchBlog() {
      try {
        let post;
        if (import.meta.env.DEV && id.startsWith("preview-")) {
          const { previewBlogs } = await import("../features/public/preview/blogs");
          post = previewBlogs.find(item => item._id === id);
        } else {
          const response = await axios.get(`/blogs/${id}`);
          post = response.data;
        }
        if (active) setBlog(post);
      } catch {
        if (active) setError("Failed to fetch the blog.");
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchBlog();
    return () => { active = false; };
  }, [id]);

  if (loading) {
    return <div>Loading...</div>;
  }

  if (error || !blog) {
    return (
      <div className="min-h-screen bg-gray-100 flex flex-col justify-center items-center p-6 text-center">
        <SEO
          title="Blog Not Found"
          description="The requested community blog could not be found."
          noindex={true}
          robots="noindex, nofollow"
        />
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Blog Not Found</h1>
        <p className="text-sm text-gray-500 mb-4">{error || "This blog does not exist or may have been removed."}</p>
        <button
          onClick={() => navigate("/blogs")}
          className="text-blue-600 hover:underline text-sm font-medium"
        >
          &larr; Return to Community Blogs
        </button>
      </div>
    );
  }

  const isPreview = import.meta.env.DEV && id.startsWith("preview-");
  const canonicalUrl = `https://www.8bloggen.com/blogs/${id}`;
  const imageUrl = blog.image
    ? resolveImageUrl(blog.image)
    : undefined;

  const blogJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "headline": blog.title,
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": canonicalUrl
    },
    ...(imageUrl ? { "image": imageUrl } : {}),
    "publisher": {
      "@type": "Organization",
      "name": "8bloggen",
      "url": "https://www.8bloggen.com"
    }
  };

  return (
    <div className="bg-[#faf8f0] text-[#172630] px-5 py-8 sm:py-14">
      <SEO
        title={blog.title}
        description={blog.content?.slice(0, 200)?.replace(/<[^>]+>/g, " ")}
        noindex={isPreview}
        canonicalUrl={isPreview ? undefined : canonicalUrl}
        ogType="article"
        image={imageUrl}
        jsonLd={blogJsonLd}
      />
      <article className="mx-auto max-w-[65ch]">
        <button onClick={() => navigate(isPreview ? "/" : "/blogs")}
          className="text-sm text-[#004c41] hover:underline">
          &larr; {isPreview ? "Back to homepage" : "Community blogs"}
        </button>
        <header className="mt-7 mb-6">
          <h1 className="font-editorial text-4xl sm:text-5xl leading-tight tracking-tight break-words">{blog.title}</h1>
          <div className="mt-3 flex flex-wrap gap-x-4 text-sm text-[#506274]">
            {blog.author?.name && <span>By {blog.author.name}</span>}
            {blog.createdAt && Number.isFinite(Date.parse(blog.createdAt)) &&
              <time dateTime={blog.createdAt}>{readerDate.format(new Date(blog.createdAt))}</time>}
          </div>
        </header>
        {imageUrl && <img src={imageUrl} alt="" className="mb-7 w-full rounded-md" />}
        <div className="prose max-w-none break-words prose-a:text-[#004c41]"
          dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(blog.content) }} />
        {!!blog.tags?.length && <p className="mt-8 border-t border-[#d2ddd2] pt-4 text-sm text-[#506274]">{blog.tags.join(" · ")}</p>}
      </article>
    </div>
  );
};

export default BlogView;

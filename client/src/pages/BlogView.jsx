import React, { useState, useEffect } from "react";
import axios from "../api/axios";
import { Link, useParams, useLocation } from "react-router-dom";
import { sanitizeRichHtml } from "../utils/sanitizeHtml";
import { resolveImageUrl } from "../utils/imageUrl";
import NotFound from "./public/NotFound";
import SEO from "../components/common/SEO";

const readerDate = new Intl.DateTimeFormat("en", { dateStyle: "long" });

const BlogView = () => {
  const { id } = useParams();
  const [blog, setBlog] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const { state } = useLocation();
  const archive = state?.tag ? "/blogs?tag=" + encodeURIComponent(state.tag) : "/blogs";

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
      } catch (err) {
        if (active) setError(err.response?.status === 404 ? "missing" : "unavailable");
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchBlog();
    return () => { active = false; };
  }, [id]);

  if (loading) {
    return <p role="status" className="mx-auto max-w-[65ch] px-5 py-12 text-[#506274]">Loading story…</p>;
  }

  if (error || !blog) return <NotFound subject="Story" temporary={error === "unavailable"} />;

  const isPreview = import.meta.env.DEV && id.startsWith("preview-");
  const canonicalUrl = `https://8history.com/blogs/${id}`;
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
      "url": "https://8history.com"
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
        <Link to={archive} className="inline-flex min-h-11 items-center text-sm text-[#004c41] hover:underline">
          ← Community blogs
        </Link>
        <header className="mt-4 mb-7">
          <h1 className="font-editorial text-4xl sm:text-5xl leading-tight tracking-tight break-words">{blog.title}</h1>
          <div className="mt-3 flex flex-wrap gap-x-4 text-sm text-[#506274]">
            {blog.author?.name && <span>By {blog.author.name}</span>}
            {blog.createdAt && Number.isFinite(Date.parse(blog.createdAt)) &&
              <time dateTime={blog.createdAt}>{readerDate.format(new Date(blog.createdAt))}</time>}
          </div>
        </header>
        {imageUrl && <img src={imageUrl} alt="" onError={event => { event.currentTarget.hidden = true; }} className="mb-7 w-full rounded-lg" />}
        <div className="prose max-w-none break-words text-lg leading-relaxed [&_p+p]:mt-5 [&_a]:underline prose-a:text-[#004c41]"
          dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(blog.content) }} />
        {!!blog.tags?.length && <nav aria-label="Related tags" className="mt-9 flex flex-wrap gap-2 border-t border-[#d2ddd2] pt-5">
          {[...new Set(blog.tags)].filter(Boolean).map(tag =>
            <Link key={tag} className="rounded-full bg-[#edf4ee] px-4 py-3 text-sm text-[#004c41] hover:underline [overflow-wrap:anywhere]"
              to={"/blogs?tag=" + encodeURIComponent(tag)}>{tag}</Link>
          )}
        </nav>}
      </article>
    </div>
  );
};

export default BlogView;

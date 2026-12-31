import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import DOMPurify from "dompurify";
import { resolveImageUrl } from "../utils/imageUrl";
import api from "../api/axios";
import SEO from "../components/common/SEO";
import "./public/ReferenceHome.css";

const storyDate = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

function excerpt(blog) {
  if (blog.summary) return blog.summary;
  const content = (blog.content || "").replace(/<\/p>|<br\s*\/?>/gi, " ");
  const text = DOMPurify.sanitize(content, { ALLOWED_TAGS: [], RETURN_DOM_FRAGMENT: true }).textContent.trim();
  return text.length > 200 ? text.slice(0, 200).trimEnd() + "…" : text;
}

export default function Blogs() {
  const [params, setParams] = useSearchParams();
  const selectedTag = params.get("tag") || "";
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setFailed(false);
      try {
        const response = await api.get("/blogs/all", {
          validateStatus: status => status === 200 || status === 404
        });
        let list = response.status === 404 ? [] : response.data;
        if (import.meta.env.DEV && list.length === 0) {
          const { previewBlogs } = await import("../features/public/preview/blogs");
          list = previewBlogs;
        }
        if (active) setBlogs(list.map(blog => ({ ...blog, summary: excerpt(blog) })));
      } catch {
        if (active) setFailed(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [attempt]);

  const tags = [...new Set(blogs.flatMap(blog => blog.tags || []).filter(Boolean))];
  const visible = selectedTag ? blogs.filter(blog => blog.tags?.includes(selectedTag)) : blogs;
  function filterBy(tag) {
    const next = new URLSearchParams(params);
    if (tag) next.set("tag", tag);
    else next.delete("tag");
    setParams(next);
  }

  return (
    <div className="voices-home flex-1 [overflow-wrap:anywhere]">
      <SEO title="Community blogs" description="Read personal stories from the 8bloggen community."
        canonicalUrl="https://8history.com/blogs" ogType="website" />
      <header className="border-b border-[#d2ddd2] bg-[#edf4ee]">
        <div className="mx-auto max-w-4xl px-5 py-7 sm:px-8 sm:py-10">
          <span className="home-kicker">In their own words</span>
          <h1 className="mb-0!">Community blogs</h1>
        </div>
      </header>
      <section aria-label="Community stories" className="mx-auto max-w-4xl px-5 py-7 sm:px-8 sm:py-10">
        {!loading && !failed && tags.length > 0 && (
          <>
          <label className="mb-5 flex items-center gap-4 text-sm font-medium md:hidden">
            Tag
            <select className="min-h-11 min-w-0 flex-1 rounded-lg border border-[#d2ddd2] bg-white px-3 text-base"
              value={selectedTag} onChange={event => filterBy(event.target.value)}>
              <option value="">All stories</option>
              {selectedTag && !tags.includes(selectedTag) && <option>{selectedTag}</option>}
              {tags.map(tag => <option key={tag}>{tag}</option>)}
            </select>
          </label>
          <div role="group" aria-label="Filter stories by tag" className="topic-list max-md:hidden!">
            {["", ...tags].map(tag => <button key={tag} aria-pressed={tag === selectedTag}
              onClick={() => filterBy(tag)}>{tag || "All stories"}</button>)}
          </div>
          </>
        )}
        {failed ? <div role="alert">
          <p>Community stories could not be loaded.</p>
          <button className="home-button mt-3" onClick={() => setAttempt(attempt + 1)}>Try again</button>
        </div> : <>
          <p role="status" className="border-b border-[#d2ddd2] pb-3 text-sm">
            {loading ? "Loading stories…" : visible.length
              ? `${visible.length} ${visible.length === 1 ? "story" : "stories"}${selectedTag ? " tagged " + selectedTag : ""}`
              : selectedTag ? `No stories tagged “${selectedTag}”.` : "No community stories published yet."}
          </p>
          {!loading && !visible.length && selectedTag && <button onClick={() => filterBy("")}
            className="mt-4 text-sm text-[#004c41] underline">Show all stories</button>}
          {!loading && <ul className="divide-y divide-[#d2ddd2]">
            {visible.map(blog => (
              <li key={blog._id} className="py-5 sm:py-6">
                <article className="group relative flex items-start gap-4 sm:items-center sm:gap-6">
                  <div className="min-w-0 flex-1">
                    {!!blog.tags?.length && <small className="story-category line-clamp-1">{blog.tags.join(" · ")}</small>}
                    <h2><Link className="block w-fit text-[clamp(22px,3vw,29px)] after:absolute after:inset-0 group-hover:text-[#004c41]" state={{ tag: selectedTag }} to={`/blogs/${blog._id}`}>{blog.title}</Link></h2>
                    {blog.summary && <p className="mt-1 max-w-[65ch] line-clamp-2">{blog.summary}</p>}
                    <div className="mt-2 flex flex-wrap gap-x-3 text-sm text-[#506274]">
                      {blog.author?.name && <span>By {blog.author.name}</span>}
                      {Number.isFinite(Date.parse(blog.createdAt)) && <time dateTime={blog.createdAt}>{storyDate.format(new Date(blog.createdAt))}</time>}
                    </div>
                  </div>
                  {blog.image && <img src={resolveImageUrl(blog.image)} alt="" loading="lazy"
                    onError={event => { event.currentTarget.hidden = true; }}
                    className="size-20 shrink-0 rounded-lg object-cover sm:order-first sm:h-28 sm:w-36" />}
                </article>
              </li>
            ))}
          </ul>}
        </>}
      </section>
    </div>
  );
}

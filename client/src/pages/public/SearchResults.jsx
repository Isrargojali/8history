// client/src/pages/public/SearchResults.jsx

import React, { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { searchPublicArticles, getPublicCategories } from "../../features/public/api/publicApi";
import "./ReferenceHome.css";
import SEO from "../../components/common/SEO";
import AdSlot from "../../components/common/AdSlot";
import Pagination from "../../components/common/Pagination";
import { CONTROLLED_TAXONOMY } from "../../constants/taxonomy";
import { FiSearch } from "react-icons/fi";

export default function SearchResults() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get("q") || "";
  const categoryParam = searchParams.get("category") || "";
  const pageParam = Math.max(1, parseInt(searchParams.get("page"), 10) || 1);

  const [inputVal, setInputVal] = useState(q);
  const [categories, setCategories] = useState(CONTROLLED_TAXONOMY);
  const [results, setResults] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [searchError, setSearchError] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadTaxonomy() {
      try {
        const cats = await getPublicCategories();
        if (Array.isArray(cats) && cats.length > 0) {
          setCategories(cats);
        }
      } catch (err) {
        console.warn("Using default controlled taxonomy for search filters:", err);
      }
    }
    loadTaxonomy();
  }, []);

  useEffect(() => {
    let active = true;
    setInputVal(q);
    if (!q.trim()) {
      setLoading(false);
      setResults([]);
      setPagination({ page: 1, total: 0, totalPages: 0 });
      return;
    }

    async function executeSearch() {
      try {
        setLoading(true);
        const data = await searchPublicArticles({
          q: q.trim(),
          category: categoryParam,
          page: pageParam,
          includeBlogs: true,
          pageSize: 12
        });

        const rows = data.results || [];
        const publishedCount = data.pagination.total;
        let samples = [];
        if (import.meta.env.DEV) {
          const { previewBlogs } = await import("../../features/public/preview/blogs");
          const term = q.trim().toLowerCase();
          samples = previewBlogs.filter(blog => (!categoryParam || blog.topic === categoryParam) &&
            [blog.title, blog.content, ...blog.tags].some(value => value.toLowerCase().includes(term)));
        }
        if (!active) return;
        const size = data.pagination.pageSize || 12;
        const start = Math.max(0, (pageParam - 1) * size - publishedCount);
        const samplePage = samples.slice(start, start + size - rows.length).map(blog => ({ ...blog, type: "blog" }));
        const total = publishedCount + samples.length;
        setResults([...rows, ...samplePage]);
        setPagination({ page: pageParam, total, totalPages: Math.ceil(total / size) });
        setSearchError(false);
      } catch {
        if (active) {
          setSearchError(true);
          setResults([]);
          setPagination({ page: 1, total: 0, totalPages: 0 });
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    executeSearch();
    return () => { active = false; };
  }, [q, categoryParam, pageParam]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (inputVal.trim()) {
      const params = new URLSearchParams();
      params.set("q", inputVal.trim());
      if (categoryParam) params.set("category", categoryParam);
      params.set("page", "1");
      setSearchParams(params);
    }
  };

  const handleCategoryFilter = (catSlug) => {
    const params = new URLSearchParams(searchParams);
    if (!catSlug) {
      params.delete("category");
    } else {
      params.set("category", catSlug);
    }
    params.set("page", "1");
    setSearchParams(params);
  };

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > pagination.totalPages) return;
    const params = new URLSearchParams(searchParams);
    params.set("page", newPage.toString());
    setSearchParams(params);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const topicName = categories.find(cat => cat.slug === categoryParam)?.name || categoryParam;
  return (
    <div className="voices-home flex-1">
      <SEO title={q ? `Search: "${q}"` : "Search stories"}
        description="Search community stories and sourced articles by place or topic."
        canonicalUrl="https://www.8bloggen.com/search" noindex />
      <header className="home-hero">
        <h1><label htmlFor="story-search">Search stories</label></h1>
        <form role="search" onSubmit={handleSubmit}>
          <FiSearch aria-hidden="true" />
          <input id="story-search" type="search" enterKeyHint="search" value={inputVal}
            onChange={event => setInputVal(event.target.value)} placeholder="Search by place or topic" required />
          <button type="submit" className="home-button">Search</button>
        </form>
      </header>

      <section className="mx-auto w-full max-w-4xl px-5 py-7 sm:px-8 sm:py-10" aria-label="Story results">
        <div role="group" aria-label="Filter by topic" className="topic-list">
          {[{ slug: "", name: "All topics" }, ...categories].map(cat => (
            <button key={cat.slug} aria-pressed={categoryParam === cat.slug}
              onClick={() => handleCategoryFilter(cat.slug)}>{cat.name}</button>
          ))}
        </div>
        <p role="status" className="border-t border-[#d2ddd2] pt-5 text-sm break-words">
          {loading ? "Searching stories…" : !q.trim() ? "Enter a place or topic to find stories."
            : searchError ? "Search is temporarily unavailable. Please try again."
            : `${pagination.total} ${pagination.total === 1 ? "result" : "results"} for “${q}”${topicName ? " in " + topicName : ""}`}
        </p>
        {!loading && !searchError && q.trim() && (
          results.length ? <>
            <ul className="mt-2 divide-y divide-[#d2ddd2]">
              {results.map(story => {
                const community = story.type === "blog";
                const topic = community ? story.tags?.[0] : story.category?.name;
                const byline = community ? story.author?.name : story.publicBylineType === "organization"
                  ? story.organization?.name : story.contributor?.name;
                return (
                  <li key={(community ? "blog-" : "article-") + story._id} className="py-5 sm:py-6">
                    <article>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className={community ? "story-kind" : "story-kind bg-[#ece7da]"}>
                          {community ? "Community story" : "Reference article"}
                        </span>
                        {topic && <small>{topic}</small>}
                      </div>
                      <h2 className="mt-2">
                        <Link className="block w-fit text-[clamp(23px,3vw,30px)]" to={community ? "/blogs/" + story._id : "/articles/" + story.slug}>
                          {story.title}
                        </Link>
                      </h2>
                      {story.summary && <p className="mt-1 max-w-[65ch] line-clamp-2">{story.summary}</p>}
                      {(byline || (!community && story.sourceCount > 0)) && (
                        <small className="mt-2 block">{[byline, !community && story.sourceCount > 0 &&
                          `${story.sourceCount} cited ${story.sourceCount === 1 ? "source" : "sources"}`].filter(Boolean).join(" · ")}</small>
                      )}
                    </article>
                  </li>
                );
              })}
            </ul>
            <AdSlot placement="SEARCH_FEED_INLINE" category={categoryParam} />
            <Pagination {...pagination} itemLabel="results" onPageChange={handlePageChange} />
          </> : <p className="mt-3 text-sm">
            {categoryParam ? <button className="text-[#004c41] underline" onClick={() => handleCategoryFilter("")}>Search all topics</button>
              : "Try another name, place, or topic."}
          </p>
        )}
      </section>
    </div>
  );
}

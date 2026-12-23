// client/src/pages/public/CategoryArchive.jsx

import React, { useState, useEffect } from "react";
import { useParams, Link, useSearchParams } from "react-router-dom";
import { getPublicCategories, getPublicArticles } from "../../features/public/api/publicApi";
import { getCoverImageUrl } from "../../utils/imageUrl";
import SEO from "../../components/common/SEO";
import Pagination from "../../components/common/Pagination";
import "./ReferenceHome.css";

export default function CategoryArchive() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const [category, setCategory] = useState(null);
  const [articles, setArticles] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const sortOrder = searchParams.get("sort") === "recently-updated" ? "recently-updated" : "newest";

  const currentPage = Math.max(1, parseInt(searchParams.get("page"), 10) || 1);

  useEffect(() => {
    let active = true;
    async function loadCategoryData() {
      try {
        setLoading(true);
        setError(false);
        const [cats, articleData] = await Promise.all([
          getPublicCategories(),
          getPublicArticles({
            category: slug,
            page: currentPage,
            pageSize: 12,
            sort: sortOrder
          })
        ]);

        if (!active) return;
        const currentCat = (cats || []).find((c) => c.slug === slug || c.key === slug);
        setCategory(currentCat || null);

        setArticles(articleData?.articles || []);
        if (articleData?.pagination) {
          setPagination(articleData.pagination);
        }
      } catch {
        if (active) setError(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCategoryData();
    return () => { active = false; };
  }, [slug, currentPage, sortOrder, attempt]);

  const handleSortChange = (newSort) => {

    const params = new URLSearchParams(searchParams);
    params.set("sort", newSort);
    params.set("page", "1");
    setSearchParams(params);
  };

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > pagination.totalPages) return;
    const params = new URLSearchParams(searchParams);
    params.set("page", newPage.toString());
    setSearchParams(params);
    window.scrollTo(0, 0);
  };

  if (loading || error || !category) {
    return <div className="voices-home flex-1 px-5 py-12">
      <div className="mx-auto max-w-[65ch]">
        {loading ? <p role="status">Loading topic…</p> : error ? <>
          <p role="alert">This topic could not be loaded.</p>
          <button className="home-button mt-4" onClick={() => setAttempt(attempt + 1)}>Try again</button>
        </> : <>
          <SEO title="Topic not found" description="This topic could not be found." noindex />
          <h1>Topic not found</h1>
          <Link className="text-[#004c41] underline underline-offset-4" to="/#category-index">Browse topics</Link>
        </>}
      </div>
    </div>;
  }
  const categoryName = category?.name || slug?.replace("-", " ") || "Category Archive";
  const canonicalUrl =
    currentPage > 1
      ? `https://www.8bloggen.com/category/${slug}?page=${currentPage}`
      : `https://www.8bloggen.com/category/${slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Reference Home",
        "item": "https://www.8bloggen.com/"
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": categoryName,
        "item": `https://www.8bloggen.com/category/${slug}`
      }
    ]
  };

  return (
    <div className="voices-home flex-1">
      <SEO title={`${categoryName} — 8bloggen Reference`}
        description={category.description || `Explore sourced articles about ${categoryName}.`}
        canonicalUrl={canonicalUrl} ogType="website" jsonLd={jsonLd} />

      <header className="border-b border-[#d2ddd2] bg-[#edf4ee]">
        <div className="mx-auto max-w-4xl px-5 py-7 sm:px-8 sm:py-10">
          <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 text-sm text-[#004c41]">
            <Link to="/">Home</Link><span aria-hidden="true">/</span><Link to="/#category-index">Topics</Link>
          </nav>
          <h1>{categoryName}</h1>
          {category.description && <p className="max-w-[65ch]">{category.description}</p>}
        </div>
      </header>

      <section aria-label="Reference articles" className="mx-auto w-full max-w-4xl px-5 py-6 sm:px-8 sm:py-9">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d2ddd2] pb-4">
          <p className="text-sm">{pagination.total} reference {pagination.total === 1 ? "article" : "articles"}</p>
          {pagination.total > 1 && <label className="flex items-center gap-2 text-sm">
            Sort by
            <select value={sortOrder} onChange={event => handleSortChange(event.target.value)}
              className="min-h-11 rounded-md border border-[#d2ddd2] bg-white px-3 text-[#004c41]">
              <option value="newest">Newest first</option>
              <option value="recently-updated">Recently updated</option>
            </select>
          </label>}
        </div>
        {articles.length ? (
          <ul className="divide-y divide-[#d2ddd2]">
            {articles.map(article => {
              const image = getCoverImageUrl(article.coverImage, true);
              const author = article.publicBylineType === "organization" ? article.organization?.name : article.contributor?.name;
              return <li key={article._id} className="py-5 sm:py-6">
                <article className="flex items-start gap-4">
                  <div className="min-w-0 flex-1">
                    <h2><Link className="block w-fit text-[clamp(23px,3vw,30px)]" to={`/articles/${article.slug}`}>{article.title}</Link></h2>
                    {article.summary && <p className="mt-1 max-w-[65ch] line-clamp-2">{article.summary}</p>}
                    <small className="mt-2 block">{[author, article.sourceCount > 0 &&
                      `${article.sourceCount} cited ${article.sourceCount === 1 ? "source" : "sources"}`].filter(Boolean).join(" · ")}</small>
                  </div>
                  {image && <img src={image} alt="" loading="lazy" className="size-16 shrink-0 rounded-md object-cover sm:size-24" />}
                </article>
              </li>;
            })}
          </ul>
        ) : <div className="py-7">
          <p>{pagination.total ? "No articles on this page." : "No reference articles have been published in this topic yet."}</p>
          <div className="mt-4 flex flex-wrap items-center gap-5">
            <Link className="home-button" to="/workspace/articles/new">Contribute a reference</Link>
            <Link className="text-sm text-[#004c41] underline underline-offset-4" to="/#category-index">Browse topics</Link>
          </div>
        </div>}
        <Pagination {...pagination} itemLabel="articles" onPageChange={handlePageChange} />
      </section>
    </div>
  );
}

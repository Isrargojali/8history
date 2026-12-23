// client/src/pages/public/ArticleReader.jsx

import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { getPublicArticleBySlug } from "../../features/public/api/publicApi";
import ArticleCard from "../../features/public/components/ArticleCard";
import SEO from "../../components/common/SEO";
import AdSlot from "../../components/common/AdSlot";
import { sanitizeRichHtml } from "../../utils/sanitizeHtml";
import { resolveImageUrl } from "../../utils/imageUrl";
import {
  FaUserCircle,
  FaMicrophone,
  FaArrowLeft
} from "react-icons/fa";

export default function ArticleReader() {
  const { slug } = useParams();

  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadArticle() {
      try {
        setLoading(true);
        setError(null);
        const data = await getPublicArticleBySlug(slug);
        if (active) setArticle(data);
      } catch (err) {
        if (!active) return;
        console.error("Failed to load reference article:", err);
        setError(
          err.response?.status === 404
            ? "Reference article not found or not yet approved for publication."
            : "Failed to load reference article. Please try again."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadArticle();
    if (!window.location.hash) window.scrollTo(0, 0);
    return () => { active = false; };
  }, [slug]);

  useEffect(() => {
    if (!loading && article && window.location.hash === "#sources") {
      document.getElementById("sources")?.focus();
    }
  }, [article, loading]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-xs text-[#667085]">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#004c41] mx-auto mb-3"></div>
        Loading reference documentation...
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <SEO
          title="Article Not Found"
          description="The requested reference article does not exist or has not been published."
          noindex={true}
          robots="noindex, nofollow"
        />
        <h1 className="font-editorial text-2xl font-semibold text-[#152033]">
          Article Not Found
        </h1>
        <p className="text-xs text-[#667085] leading-relaxed">
          {error || "The requested reference article does not exist or has not been published."}
        </p>
        <div className="pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#004c41] font-bold hover:underline"
          >
            <FaArrowLeft className="text-[10px]" />
            <span>Return to Reference Catalog</span>
          </Link>
        </div>
      </div>
    );
  }

  const { revision, category, contributor, organization, related = [] } = article;
  const canonicalUrl = `https://www.8bloggen.com/articles/${article.slug}`;
  const isOrgByline = article.publicBylineType === "organization" && organization;
  const authorName = isOrgByline ? organization.name : (contributor?.name || "Editorial Contributor");
  const authorId = contributor?._id || "";
  const sources = revision.sources || [];

  const publishedDateFormatted = new Date(article.publishedAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });

  const updatedDateFormatted = article.lastPublicUpdateAt
    ? new Date(article.lastPublicUpdateAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric"
      })
    : null;

  // JSON-LD Author Schema (Person vs Organization based on public byline)
  const authorSchema = isOrgByline
    ? {
        "@type": "Organization",
        "name": organization.name,
        "url": `https://www.8bloggen.com/organizations/${organization.slug}`
      }
    : {
        "@type": "Person",
        "name": authorName,
        ...(contributor ? { "url": `https://www.8bloggen.com/contributors/${contributor.slug || contributor._id}` } : {})
      };

  // JSON-LD Article & BreadcrumbList Schema
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "headline": revision.title,
        "description": article.seo?.metaDescription || revision.summary || "",
        "datePublished": article.publishedAt,
        "dateModified": article.lastPublicUpdateAt || article.publishedAt,
        "author": authorSchema,
        "publisher": {
          "@type": "Organization",
          "name": "8bloggen",
          "url": "https://www.8bloggen.com",
          "logo": {
            "@type": "ImageObject",
            "url": "https://www.8bloggen.com/assets/logo.png"
          }
        },
        "mainEntityOfPage": {
          "@type": "WebPage",
          "@id": canonicalUrl
        },
        ...(article.coverImage?.url ? { "image": resolveImageUrl(article.coverImage.url) } : {})
      },
      {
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
            "name": category?.name || "Reference",
            "item": `https://www.8bloggen.com/category/${category?.slug || "places"}`
          },
          {
            "@type": "ListItem",
            "position": 3,
            "name": revision.title,
            "item": canonicalUrl
          }
        ]
      }
    ]
  };

  const coverImageUrl = article.coverImage
    ? resolveImageUrl(article.coverImage.variants?.large?.url || article.coverImage.url)
    : null;
  const ogImageUrl = article.coverImage
    ? resolveImageUrl(article.coverImage.variants?.og?.url || article.coverImage.url)
    : null;

  return (
    <div className="bg-[#faf8f0] text-[#172630] px-5 py-8 sm:py-14 space-y-7 [overflow-wrap:anywhere]">
      <SEO
        title={revision.title}
        description={article.seo?.metaDescription || revision.summary}
        canonicalUrl={canonicalUrl}
        ogType="article"
        image={ogImageUrl}
        imageAlt={article.coverImage?.altText || revision.title}
        publishedTime={article.publishedAt}
        modifiedTime={article.lastPublicUpdateAt || article.publishedAt}
        author={authorName}
        jsonLd={jsonLd}
      />

      <nav aria-label="Breadcrumb" className="mx-auto max-w-[65ch] flex flex-wrap items-center gap-2 text-sm text-[#004c41]">
        <Link to="/" className="hover:underline">Home</Link>
        {category?.slug && <><span aria-hidden="true">/</span>
          <Link className="hover:underline" to={`/category/${category.slug}`}>{category.name}</Link></>}
      </nav>
      <article className="mx-auto max-w-[65ch] space-y-7">
        <header className="border-b border-[#d2ddd2] pb-5">
          <span className="text-xs font-semibold text-[#004c41]">Reference article</span>
          <h1 className="mt-2 font-editorial text-4xl sm:text-5xl leading-tight tracking-tight">{revision.title}</h1>
          {revision.summary && <p className="mt-3 text-base sm:text-lg leading-relaxed text-[#506274]">{revision.summary}</p>}
          <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-[#506274]">
            {isOrgByline && <span>Published by <Link className="text-[#004c41] hover:underline" to={`/organizations/${organization.slug}`}>{organization.name}</Link>
              {(article.byline?.isVerifiedOrg || organization.verificationStatus === "VERIFIED") && " · Verified organization"}</span>}
            {contributor?.name && <span>By {authorId ? <Link className="text-[#004c41] hover:underline" to={`/contributors/${authorId}`}>{contributor.name}</Link> : contributor.name}</span>}
            <time dateTime={article.publishedAt}>{publishedDateFormatted}</time>
            {updatedDateFormatted && updatedDateFormatted !== publishedDateFormatted &&
              <span>Updated <time dateTime={article.lastPublicUpdateAt}>{updatedDateFormatted}</time></span>}
            {revision.revisionNumber && <span>Revision {revision.revisionNumber}</span>}
          </div>
          <a href="#sources" className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-[#004c41] underline underline-offset-4">
            View sources ({sources.length})
          </a>
          {sources.length > 0 && article.verificationState?.toUpperCase() === "VERIFIED" &&
            <span className="ml-3 text-xs text-[#506274]">Sources verified</span>}
        </header>
        {/* Article Cover Image (Part 23 & 47) */}
        {coverImageUrl && (
          <figure className="my-6 rounded-md overflow-hidden">
            <div className="w-full max-h-[500px] overflow-hidden bg-slate-100 flex items-center justify-center">
              <img
                src={coverImageUrl}
                alt={article.coverImage.altText || ""}
                loading="eager"
                width={article.coverImage.width || undefined}
                height={article.coverImage.height || undefined}
                className="w-full h-auto max-h-[500px] object-cover"
              />
            </div>
            {(article.coverImage.caption || article.coverImage.credit) && (
              <figcaption className="pt-2 text-sm text-[#506274] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                {article.coverImage.caption && (
                  <span className="font-serif italic text-slate-700">{article.coverImage.caption}</span>
                )}
                {article.coverImage.credit && (
                  <span className="text-[11px] text-slate-500 font-mono sm:text-right">
                    Photo: {article.coverImage.credit}
                    {article.coverImage.rights?.licenseType && article.coverImage.rights.licenseType !== "UNKNOWN"
                      ? ` / ${article.coverImage.rights.licenseType.replace(/_/g, " ")}`
                      : ""}
                  </span>
                )}
              </figcaption>
            )}
          </figure>
        )}

        {/* Oral Source Editorial Notice if applicable */}
        {article.hasOralSources && (
          <aside
            aria-label="Oral Source Statement"
            className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-950 flex items-start gap-3"
          >
            <FaMicrophone className="mt-0.5 text-amber-700 shrink-0 text-sm" />
            <div className="leading-relaxed">
              <strong className="font-semibold">Oral and Field Source Notice:</strong> This reference article includes locally documented testimony from regional elders or knowledge-bearers, reviewed and corroboratively vetted by editorial moderation.
            </div>
          </aside>
        )}

        {/* Main Article Body (Sanitized HTML) */}
        <section
          className="prose max-w-none prose-headings:font-editorial prose-headings:text-[#172630] prose-a:text-[#004c41] prose-p:leading-relaxed [&_pre]:overflow-x-auto [&_table]:block [&_table]:overflow-x-auto"
          dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(revision.contentHTML) }}
        />

        {/* Commercial Advertising Placement (Part 7 & 26: After content, strictly BEFORE Sources) */}
        <AdSlot
          placement="ARTICLE_BEFORE_SOURCES"
          category={article.categoryKey || article.category?.key}
          articleId={article._id}
        />

        {/* ----------------------------------------------------------- */}
        {/* FIRST-CLASS SOURCE BIBLIOGRAPHY                             */}
        {/* ----------------------------------------------------------- */}
        <section id="sources" tabIndex={-1} aria-labelledby="sources-heading"
          className="scroll-mt-28 border-t border-[#d2ddd2] pt-6 focus-visible:outline-[#004c41]">
          <h2 id="sources-heading" className="font-editorial text-3xl">Sources <span className="text-lg text-[#506274]">({sources.length})</span></h2>
          {sources.length === 0 && <p className="mt-3 text-sm text-[#506274]">No sources listed.</p>}
          <ol className="mt-2 list-decimal pl-6 marker:text-[#506274]">
            {sources.map((src, idx) => (
              <li key={src._id || idx} className="border-b border-[#d2ddd2] py-4 pl-1">
                {src.type === "web" ? <>
                  {src.url ? <a href={src.url} target="_blank" rel="noopener noreferrer"
                    className="text-[#004c41] underline underline-offset-4">{src.title || src.url}</a> : <span>{src.title}</span>}
                  <p className="mt-1 text-sm text-[#506274]">{["Web source", src.author, src.publisher, src.publicationDate].filter(Boolean).join(" · ")}</p>
                </> : <>
                  <p>{src.personName}</p>
                  <p className="mt-1 text-sm text-[#506274]">{["Oral source", src.role, src.location,
                    src.interviewDate && new Date(src.interviewDate).toLocaleDateString()].filter(Boolean).join(" · ")}</p>
                </>}
              </li>
            ))}
          </ol>
        </section>
        {/* Contributor Profile Card */}
        <section className="pt-6 border-t border-[#D8E0EA]">
          <div className="p-4 sm:p-6 rounded-md bg-[#edf4ee] border border-[#d2ddd2] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4">
              {contributor?.avatar ? (
                <img
                  src={contributor.avatar}
                  alt={authorName}
                  className="w-12 h-12 rounded-full object-cover border border-slate-300 shrink-0"
                />
              ) : (
                <FaUserCircle className="text-slate-400 text-4xl shrink-0" />
              )}
              <div className="space-y-1">
                <span className="text-[10px] font-mono uppercase text-slate-400 block tracking-wider">
                  ABOUT THE CONTRIBUTOR
                </span>
                <h3 className="font-bold text-sm text-[#152033]">
                  {contributor?.name || authorName}
                </h3>
                {contributor?.bio && (
                  <p className="text-xs text-[#667085] leading-relaxed max-w-md">
                    {contributor.bio}
                  </p>
                )}
              </div>
            </div>

            {authorId && (
              <Link
                to={`/contributors/${authorId}`}
                className="px-4 py-2 rounded-lg bg-white border border-slate-300 hover:border-slate-400 text-xs font-semibold text-[#152033] transition shrink-0"
              >
                View Profile &rarr;
              </Link>
            )}
          </div>
        </section>
      </article>

      {/* ------------------------------------------------------------- */}
      {/* RELATED REFERENCES SECTION                                    */}
      {/* ------------------------------------------------------------- */}
      {related.length > 0 && (
        <aside aria-label="Related References" className="max-w-[65ch] mx-auto pt-8 border-t border-[#D8E0EA] space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#D8E0EA]">
            <h2 className="font-editorial text-2xl font-semibold text-[#152033]">
              Related References in {category?.name || "This Category"}
            </h2>
            <Link
              to={`/category/${category?.slug || "places"}`}
              className="text-xs font-semibold text-[#004c41] hover:underline"
            >
              Browse Category Archive &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {related.map((rel) => (
              <ArticleCard key={rel._id} article={rel} />
            ))}
          </div>
        </aside>
      )}
    </div>
  );
}

// client/src/pages/public/OrganizationProfile.jsx

import React, { useState, useEffect } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import { getPublicOrganization } from "../../features/public/api/publicApi";
import PublishedStories from "../../features/public/components/PublishedStories";
import SEO from "../../components/common/SEO";
import Pagination from "../../components/common/Pagination";
import "./ReferenceHome.css";

export default function OrganizationProfile() {
  const { slug } = useParams();

  const [params, setParams] = useSearchParams();
  const page = Math.max(1, parseInt(params.get("page"), 10) || 1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadOrg() {
      try {
        setLoading(true);
        setError(null);
        const res = await getPublicOrganization(slug, { page });
        if (active) setData(res);
      } catch (err) {
        if (!active) return;
        setError(
          err.response?.status === 404
            ? "Organization profile not found."
            : "Failed to load organization profile. Please try again."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadOrg();
    if (page === 1) window.scrollTo(0, 0);
    return () => { active = false; };
  }, [slug, page]);

  useEffect(() => {
    if (page > 1 && !loading && data) document.getElementById("published-stories")?.focus();
  }, [loading, data, page]);

  if (loading || error || !data?.organization) {
    return <div className="voices-home flex-1 px-5 py-10">
      <div className="mx-auto max-w-[65ch]">
        {loading ? <p role="status">Loading organization…</p> : <>
          <SEO title="Organization unavailable" description={error} noindex />
          <h1>Organization unavailable</h1>
          <p role="alert">{error || "This profile could not be loaded."}</p>
          <Link className="mt-3 inline-block text-[#004c41] underline" to="/">Back to homepage</Link>
        </>}
      </div>
    </div>;
  }
  const { organization, articles = [], publishedCount = 0 } = data;
  const isVerified = organization.verificationStatus === "VERIFIED";
  const canonicalUrl = `https://www.8bloggen.com/organizations/${organization.slug}`;

  // JSON-LD Organization & BreadcrumbList Schema
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "name": organization.name,
        "description": organization.description || "",
        "url": organization.website || canonicalUrl,
        ...(organization.logo ? { "logo": organization.logo } : {}),
        ...(organization.location ? { "address": organization.location } : {})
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
            "name": organization.name,
            "item": canonicalUrl
          }
        ]
      }
    ]
  };

  return (
    <div className="voices-home flex-1 [overflow-wrap:anywhere]">
      <SEO title={organization.name}
        description={organization.description || `Read published references from ${organization.name} on 8bloggen.`}
        canonicalUrl={canonicalUrl} ogType="profile" image={organization.logo || undefined} jsonLd={jsonLd} />

      <header className="border-b border-[#d2ddd2] bg-[#edf4ee] px-5 py-7 sm:py-10">
        <div className="mx-auto max-w-[65ch]">
          <Link to="/" className="text-sm text-[#004c41] hover:underline">← Home</Link>
          <div className="mt-5 flex items-center gap-4">
            {organization.logo && <img src={organization.logo} alt="" width="72" height="72"
              className="size-14 shrink-0 rounded-md object-contain sm:size-[72px]" />}
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[#004c41]" title={isVerified ? "8bloggen has confirmed this organization’s identity." : undefined}>
                {isVerified ? "Verified organization" : "Community organization"}
              </span>
              <h1 className="mt-1 mb-0!">{organization.name}</h1>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm text-[#506274]">
            {organization.location && <span>{organization.location}</span>}
            {Number.isFinite(Date.parse(organization.createdAt)) && <span>Publishing since {new Date(organization.createdAt).getFullYear()}</span>}
            {organization.website && <a href={organization.website} target="_blank" rel="noopener noreferrer"
              className="text-[#004c41] underline underline-offset-4">Visit website</a>}
            {publishedCount > 0 && <a href="#published-stories" className="text-[#004c41] underline underline-offset-4">
              {publishedCount} published {publishedCount === 1 ? "story" : "stories"}
            </a>}
          </div>
          {organization.description && <p className="mt-4 whitespace-pre-line leading-relaxed">{organization.description}</p>}
        </div>
      </header>

      <PublishedStories articles={articles} emptyMessage={publishedCount ? "No stories on this page." : "No published stories yet."}>
        {data.pagination && <Pagination {...data.pagination} itemLabel="stories" onPageChange={nextPage => {
          const next = new URLSearchParams(params);
          next.set("page", String(nextPage));
          setParams(next);
        }} />}
        {!articles.length && page > 1 && <Link to={`/organizations/${organization.slug}`} className="text-sm text-[#004c41] underline">Back to first page</Link>}
      </PublishedStories>
    </div>
  );
}

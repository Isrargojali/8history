// client/src/pages/public/ContributorProfile.jsx

import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { getPublicContributor } from "../../features/public/api/publicApi";
import "./ReferenceHome.css";
import SEO from "../../components/common/SEO";
import PublishedStories from "../../features/public/components/PublishedStories";

export default function ContributorProfile() {
  const { id } = useParams();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      try {
        setLoading(true);
        setError(null);
        const res = await getPublicContributor(id);
        if (active) setData(res);
      } catch (err) {
        if (!active) return;
        setError(
          err.response?.status === 404
            ? "Contributor profile not found."
            : "Failed to load contributor profile."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();
    window.scrollTo(0, 0);
    return () => { active = false; };
  }, [id]);

  if (loading || error || !data) {
    return <div className="voices-home flex-1 px-5 py-10">
      <div className="mx-auto max-w-[65ch]">
        {loading ? <p role="status">Loading contributor…</p> : <>
          <SEO title="Contributor unavailable" description={error} noindex />
          <h1>Contributor unavailable</h1>
          <p role="alert">{error || "This profile could not be loaded."}</p>
          <Link className="mt-3 inline-block text-[#004c41] underline" to="/">Back to homepage</Link>
        </>}
      </div>
    </div>;
  }
  const { contributor, publishedCount, articles = [] } = data;
  const joinedDateFormatted = contributor.joinedDate
    ? new Date(contributor.joinedDate).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long"
      })
    : null;

  const canonicalUrl = `https://www.8bloggen.com/contributors/${contributor.slug || contributor._id}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "name": contributor.name,
        "description": contributor.bio || "",
        "url": canonicalUrl,
        ...(contributor.avatar ? { "image": contributor.avatar } : {}),
        ...(contributor.location ? { "homeLocation": contributor.location } : {})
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
            "name": contributor.name,
            "item": canonicalUrl
          }
        ]
      }
    ]
  };

  return (
    <div className="voices-home flex-1 [overflow-wrap:anywhere]">
      <SEO title={contributor.name}
        description={contributor.bio || `Read published references by ${contributor.name} on 8bloggen.`}
        canonicalUrl={canonicalUrl} ogType="profile" image={contributor.avatar || undefined} jsonLd={jsonLd} />

      <header className="border-b border-[#d2ddd2] bg-[#edf4ee] px-5 py-7 sm:py-10">
        <div className="mx-auto max-w-[65ch]">
          <Link to="/" className="text-sm text-[#004c41] hover:underline">← Home</Link>
          <div className="mt-5 flex items-center gap-4">
            {contributor.avatar && <img src={contributor.avatar} alt="" width="72" height="72"
              className="size-14 shrink-0 rounded-full object-cover sm:size-[72px]" />}
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[#004c41]">Contributor</span>
              <h1 className="mt-1 mb-0!">{contributor.name}</h1>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm text-[#506274]">
            {contributor.location && <span>{contributor.location}</span>}
            {joinedDateFormatted && <span>Joined {joinedDateFormatted}</span>}
            {publishedCount > 0 && <a className="text-[#004c41] underline underline-offset-4" href="#published-stories">
              {publishedCount} published {publishedCount === 1 ? "story" : "stories"}
            </a>}
          </div>
          {contributor.bio && <p className="mt-4 whitespace-pre-line leading-relaxed">{contributor.bio}</p>}
        </div>
      </header>

      <PublishedStories articles={articles} />
    </div>
  );
}

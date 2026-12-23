import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiArrowRight, FiSearch } from "react-icons/fi";

import { SITE_CONFIG } from "../../config/site";
import SEO from "../../components/common/SEO";
import HomeDisplayAd from "../../components/common/HomeDisplayAd";
import AdSlot from "../../components/common/AdSlot";
import api from "../../api/axios";
import { getPublicArticles } from "../../features/public/api/publicApi";
import { CONTROLLED_TAXONOMY } from "../../constants/taxonomy";
import { getCoverImageUrl } from "../../utils/imageUrl";
import "./ReferenceHome.css";

const homeJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "name": "8bloggen",
        "alternateName": SITE_CONFIG.fullName,
        "url": "https://www.8bloggen.com/",
        "description":
          SITE_CONFIG.defaultDescription,
        "potentialAction": {
          "@type": "SearchAction",
          "target": "https://www.8bloggen.com/search?q={search_term_string}",
          "query-input": "required name=search_term_string"
        }
      },
      {
        "@type": "Organization",
        "name": "8bloggen",
        "url": "https://www.8bloggen.com/",
        "logo": "https://www.8bloggen.com/assets/logo.png"
      }
    ]
  };

const writePath = "/workspace/articles/new";
const dateFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" });

function referenceStory(article) {
  return {
    href: "/articles/" + article.slug,
    type: "Reference article",
    title: article.title,
    summary: article.summary,
    category: article.category?.name,
    topic: article.category?.slug,
    author: article.publicBylineType === "organization" ? article.organization?.name : article.contributor?.name,
    date: article.publishedAt,
    cover: article.coverImage,
    featured: article.isFeatured
  };
}

function communityStory(post) {
  return {
    href: "/blogs/" + post._id,
    type: "Community story",
    title: post.title,
    author: post.author?.name,
    date: post.createdAt,
    summary: post.summary,
    category: post.category,
    topic: post.topic,
    cover: post.image
  };
}

function StoryPhoto({ story, lead = false }) {
  const src = getCoverImageUrl(story.cover, !lead);
  const [failedSrc, setFailedSrc] = useState(null);
  if (!src || failedSrc === src) return null;
  return (
    <figure className={lead ? "lead-photo" : "story-thumb"}>
      <img src={src} alt={lead ? story.cover?.altText || "" : ""}
        loading={lead ? "eager" : "lazy"} onError={() => setFailedSrc(src)} />
      {lead && story.cover?.credit && <figcaption>Image credit: {story.cover.credit}</figcaption>}
    </figure>
  );
}

function Byline({ story }) {
  const date = new Date(story.date);
  return <small>{[story.author, story.date && Number.isFinite(+date) && dateFormat.format(date)].filter(Boolean).join("  ·  ")}</small>;
}

export default function ReferenceHome() {
  const navigate = useNavigate();
  const [mobile, setMobile] = useState(() => window.matchMedia("(max-width: 760px)").matches);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 760px)");
    const update = () => setMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const [references, setReferences] = useState([]);
  const [blogs, setBlogs] = useState([]);
  const [samples, setSamples] = useState([]);
  const [topic, setTopic] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [feedError, setFeedError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const [articles, posts] = await Promise.allSettled([
        getPublicArticles({ pageSize: 12, sort: "newest" }),
        api.get("/blogs/all")
      ]);
      const preview = import.meta.env.DEV ? await import("../../features/public/preview/blogs") : null;
      if (!active) return;
      if (preview) setSamples(preview.previewBlogs.map(communityStory));
      const entries = articles.value?.articles || [];
      const unique = new Map(entries.map(article => [article.slug, referenceStory(article)]));
      setReferences([...unique.values()]);
      setBlogs((posts.value?.data || []).slice(0, 12).map(communityStory));
      setFeedError(articles.status === "rejected" || (posts.status === "rejected" && posts.reason?.response?.status !== 404));
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, [attempt]);

  const published = [...references, ...blogs].sort((a, b) => new Date(b.date) - new Date(a.date));
  const all = [...published, ...samples.slice(0, Math.max(0, 10 - published.length))];
  const lead = references.find(story => story.featured) || published.find(story => story.cover) || all[0];
  const remaining = all.filter(story => story.href !== lead?.href);
  const moreStories = remaining.slice(0, Math.min(3, Math.floor(remaining.length / 2)));
  const latest = remaining.slice(moreStories.length).filter(story => !topic || story.topic === topic).slice(0, 6);

  return <>
    <SEO title={SITE_CONFIG.fullName} canonicalUrl="https://www.8bloggen.com/"
      description={SITE_CONFIG.defaultDescription} ogType="website" jsonLd={homeJsonLd} />
      <section className="home-hero">
        <h1><label htmlFor="home-search">Explore the stories</label></h1>
        <form role="search" onSubmit={event => {
          event.preventDefault();
          if (query.trim()) navigate("/search?q=" + encodeURIComponent(query.trim()));
        }}>
          <FiSearch aria-hidden="true" />
          <input id="home-search" type="search" enterKeyHint="search" placeholder="Search by place or topic" value={query} onChange={event => setQuery(event.target.value)} required />
          <button type="submit" className="home-button">Search</button>
        </form>
      </section>

      <section id="featured" className="home-section home-featured"><div className="home-wrap">
        <div className="section-top"><h2>Top stories</h2></div>
        <div className="featured-layout">
        {lead ? <div className="feature-grid">
          <article className="lead-story">
            {lead.category && <p className="story-category">{lead.category}</p>}
            <span className="story-kind">{lead.type}</span>
            <h3><Link to={lead.href}>{lead.title}</Link></h3>
            {lead.summary && <p>{lead.summary}</p>}
            <Byline story={lead} />
            <StoryPhoto story={lead} lead />
          </article>
          {moreStories.length > 0 && <div className="more-stories">
            {moreStories.map(story => <Link className="side-story" key={story.href} to={story.href}>
              <StoryPhoto story={story} /><div><span className="story-kind">{story.type}</span><h3>{story.title}</h3><Byline story={story} /></div>
            </Link>)}
          </div>}
        </div> : <p role="status">{loading ? "Loading featured stories…" : feedError ? "Featured stories are temporarily unavailable." : "New stories will appear here as they are published."}</p>}
        <div className="home-sidebar">
          <AdSlot placement="HOME_AFTER_FEATURED" variant="sidebar" fallback={import.meta.env.DEV && (
            <aside className="sponsor-sidebar" aria-label="Sample sponsored post">
              <span className="sponsor-label">Sponsored · Preview</span>
              <h3>A notebook for the road</h3>
              <p>A pocket journal, a pencil, and the little things you notice when you travel slowly.</p>
            </aside>
          )} />
          {!mobile && <HomeDisplayAd />}
        </div>
        </div>
      </div></section>

      <section id="latest" className="home-section home-latest"><div className="home-wrap">
        <div className="section-top"><div><span className="home-kicker">Fresh from the community</span><h2>Latest stories</h2></div>
          {!loading && <small aria-live="polite">{latest.length} {latest.length === 1 ? "story" : "stories"}</small>}</div>
        <div id="category-index" role="group" aria-label="Filter latest stories by topic" className="topic-list">
          {[{ slug: "", name: "All stories" }, ...CONTROLLED_TAXONOMY].map(cat =>
            <button key={cat.slug} aria-pressed={topic === cat.slug} onClick={() => setTopic(cat.slug)}>{cat.name}</button>)}
        </div>
        {latest.map(story => <article key={story.href} className="latest-row">
          <StoryPhoto story={story} /><div className="latest-body">
            {story.category && <p className="story-category">{story.category}</p>}
            <span className="story-kind">{story.type}</span>
            <h3><Link to={story.href}>{story.title}</Link></h3>{story.summary && <p>{story.summary}</p>}
          </div>
          <div className="latest-meta"><Byline story={story} /><Link to={story.href} aria-label={"Read " + story.title}>Read story <FiArrowRight /></Link></div>
        </article>)}
        {!latest.length && <p role="status">{loading ? "Loading latest stories…" : "No recent stories to display."}</p>}
        {topic && <Link className="archive-link" to={"/category/" + topic}>Browse the full topic archive <FiArrowRight /></Link>}
        {feedError && <p role="status">Some stories could not be loaded. <button className="retry-feed" onClick={() => setAttempt(attempt + 1)}>Try again</button></p>}
      </div></section>

      {mobile && <HomeDisplayAd />}
      <section id="verification" className="home-about"><div className="home-wrap">
        <div><span className="home-kicker">About 8bloggen</span><h2>Local voices, told in their own words.</h2></div>
        <div><p>8bloggen brings together personal stories and sourced articles from different communities.</p><p>References show their sources. Community stories are personal accounts, and sponsored posts are clearly marked.</p></div>
      </div></section>
      <section className="home-invite"><div className="home-wrap">
        <span className="home-kicker">Your voice belongs here</span><h2><Link to={writePath}>Have a story to share?</Link></h2>
        <p>Share a place, a memory or a tradition with readers everywhere.</p>
      </div></section>
  </>;
}

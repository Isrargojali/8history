import React from "react";
import { Link } from "react-router-dom";
import { FiSearch } from "react-icons/fi";
import SEO from "../../components/common/SEO";

export default function NotFound({ subject = "Page", temporary = false }) {
  const title = temporary ? "We couldn’t load this " + subject.toLowerCase() : subject + " not found";
  const description = temporary
    ? "Try again in a moment, or search for another story."
    : "This link may have changed. Search for a story or explore the latest posts.";

  return <div className="voices-home">
    <SEO title={title + " | 8bloggen"} description={description} noindex />
    <section className="home-hero">
      <span className="home-kicker">{temporary ? "Temporarily unavailable" : "Error 404"}</span>
      <h1>{title}</h1>
      <p className="mx-auto mb-6 max-w-md">{description}</p>
      <form role="search" action="/search">
        <FiSearch aria-hidden="true" />
        <input type="search" name="q" aria-label="Search stories" placeholder="Search by place or topic" required />
        <button type="submit" className="home-button">Search</button>
      </form>
    </section>
    <nav aria-label="Continue exploring" className="flex flex-wrap justify-center gap-x-7 gap-y-3 px-5 py-9 text-sm font-medium text-[#004c41]">
      <Link to="/">Home</Link>
      <Link to="/blogs">Community blogs</Link>
      <a href="/#latest">Latest stories →</a>
    </nav>
  </div>;
}

import React from "react";
import { Link } from "react-router-dom";
import { FiBookOpen } from "react-icons/fi";
import { LuMountain } from "react-icons/lu";
import { SITE_CONFIG } from "../../config/site";
import "../../pages/public/ReferenceHome.css";

function Brand() {
  return <Link to="/" className="home-brand" aria-label="8bloggen homepage">
    <span className="mountain-mark"><LuMountain aria-hidden="true" /></span>
    <span><strong>8bloggen</strong><small>{SITE_CONFIG.tagline}</small></span>
  </Link>;
}

export default function CommunityLayout({ children }) {
  return <div className="voices-home">
    <a className="home-skip" href="#main-content">Skip to main content</a>
    <header className="home-header"><div className="home-wrap">
      <Brand />
      <nav aria-label="Homepage sections"><a href="/#featured">Top stories</a><a href="/#latest">Latest stories</a><a href="/#category-index">Topics</a></nav>
      <Link className="home-button" to="/workspace/articles/new"><FiBookOpen /> Write a story</Link>
    </div></header>

    <main id="main-content" tabIndex={-1}>
      {children}
    </main>
    <footer className="home-footer"><div className="home-wrap">
      <div><Link className="footer-brand" to="/"><LuMountain /> 8bloggen</Link><p>Independent stories about people, places and traditions.</p><small>© {new Date().getFullYear()} 8bloggen</small></div>
      <nav aria-label="Explore"><strong>Explore</strong><a href="/#featured">Top stories</a><a href="/#latest">Latest stories</a><a href="/#category-index">Browse topics</a></nav>
      <nav aria-label="Community"><strong>Community</strong><Link to="/about">About 8bloggen</Link><Link to="/blogs">Community blogs</Link><Link to="/contact">Contact 8bloggen</Link></nav>
    </div></footer>
  </div>;
}

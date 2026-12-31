import React from "react";
import { AuthContext } from "../../context/AuthContext";
import { Link, useLocation } from "react-router-dom";
import { FiBookOpen } from "react-icons/fi";
import logo from "../../assets/logo.png";
import { SITE_CONFIG } from "../../config/site";
import "../../pages/public/ReferenceHome.css";

function Brand() {
  return <Link to="/" className="home-brand" aria-label="8bloggen homepage">
    <img src={logo} alt="8bloggen" className="h-10 w-auto" />
    <small>{SITE_CONFIG.tagline}</small>
  </Link>;
}

export default function CommunityLayout({ children }) {
  const { user, logout } = React.useContext(AuthContext);
  const { pathname } = useLocation();
  const reader = /^\/(blogs|articles)\/[^/]+\/?$/i.test(pathname);
  return <div className="min-h-screen flex flex-col bg-[#faf8f0] text-[#172630]">
    <a className="home-skip" href="#main-content">Skip to main content</a>
    <header className="voices-home home-header"><div className="home-wrap">
      <Brand />
      <nav aria-label="Explore stories"><a href="/#featured">Top stories</a><a href="/#latest">Latest stories</a><a href="/#category-index">Topics</a><Link to="/search">Search</Link></nav>
      <div className="home-actions">
        {user ? <details key={pathname} className="relative">
          <summary className="cursor-pointer">Account</summary>
          <div className="absolute right-0 top-full z-20 mt-2 grid w-44 gap-3 rounded-lg border border-[#d2ddd2] bg-white p-4 shadow-lg">
            <Link to="/workspace">Workspace</Link>
            {(user.isAdmin || user.role === "admin") ? <Link to="/internal">Admin dashboard</Link>
              : user.role === "moderator" && <Link to="/internal/moderation">Moderation</Link>}
            <button type="button" className="text-left" onClick={logout}>Sign out</button>
          </div>
        </details> : <Link to="/login">Sign in</Link>}
        <Link className="home-button" to="/workspace/articles/new"><FiBookOpen /> Write a story</Link>
      </div>
    </div></header>

    <main id="main-content" tabIndex={-1} className={reader ? "flex-1" : "voices-home flex-1"}>
      {children}
    </main>
    <footer className="voices-home home-footer"><div className="home-wrap">
      <div><Link className="footer-brand" to="/"><img src={logo} alt="8bloggen" className="h-12 w-auto rounded-md bg-[#faf8f0] p-1" /></Link><p>Independent stories about people, places and traditions.</p><small>© {new Date().getFullYear()} 8bloggen</small></div>
      <nav aria-label="Explore"><strong>Explore</strong><a href="/#featured">Top stories</a><a href="/#latest">Latest stories</a><a href="/#category-index">Browse topics</a></nav>
      <nav aria-label="Community"><strong>Community</strong><Link to="/about">About 8bloggen</Link><Link to="/blogs">Community blogs</Link><Link to="/contact">Contact 8bloggen</Link></nav>
    </div></footer>
  </div>;
}

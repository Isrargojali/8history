import React, { useContext, useRef } from "react";
import { Link, NavLink } from "react-router-dom";
import logo from "../../assets/logo.png";
import { FiMenu, FiX } from "react-icons/fi";
import { AuthContext } from "../../context/AuthContext";
import { adminSections } from "./adminSections";

export default function InternalModeratorLayout({ children }) {
  const { user, logout } = useContext(AuthContext);
  const menu = useRef(null);
  const sections = adminSections(user);
  const close = () => menu.current?.close();

  const navigation = <nav aria-label="Administration" className="desk-links">
    <NavLink to="/internal" end onClick={close}>Overview</NavLink>
    {sections.map(({ path, title }) =>
      <NavLink key={path} to={"/internal/" + path} onClick={close}>{title}</NavLink>
    )}
  </nav>;

  return <div className="admin-root min-h-screen">
    <a href="#desk" className="sr-only focus:not-sr-only">Skip to content</a>
    <header className="desk-bar">
      <div className="desk-wrap flex items-center justify-between gap-4">
        <Link to="/internal" className="flex items-center gap-2 font-editorial text-xl">
          <img src={logo} alt="8bloggen" className="h-10 w-auto" />
        </Link>
        <div className="hidden lg:block">{navigation}</div>
        <div className="flex items-center gap-4 text-sm">
          <Link to="/" className="hover:underline">View site</Link>
          <button className="hidden lg:block" onClick={logout}>Sign out</button>
          <button className="lg:hidden" aria-label="Open menu" onClick={() => menu.current.showModal()}><FiMenu size={22} /></button>
        </div>
      </div>
    </header>
    <dialog ref={menu} aria-label="Admin menu" className="desk-menu">
      <div className="flex items-center justify-between">
        <strong>Menu</strong>
        <button onClick={close} aria-label="Close menu"><FiX size={20} /></button>
      </div>
      {navigation}
      <Link to="/workspace">Workspace</Link>
      <button onClick={logout}>Sign out</button>
    </dialog>
    <main id="desk" tabIndex={-1} className="flex min-w-0 flex-col">{children}</main>
  </div>;
}

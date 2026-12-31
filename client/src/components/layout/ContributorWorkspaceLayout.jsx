import React, { useContext, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import logo from "../../assets/logo.png";
import { FiChevronDown, FiEdit3, FiX } from "react-icons/fi";
import { AuthContext } from "../../context/AuthContext";
import { WorkspaceContext } from "../../context/WorkspaceContext";
import CreateOrganizationModal from "../../features/organizations/components/CreateOrganizationModal";
import "./ContributorWorkspace.css";

export default function ContributorWorkspaceLayout({ children }) {
  const { user, logout } = useContext(AuthContext);
  const { organizations, activeWorkspace, switchWorkspace, refreshOrganizations } = useContext(WorkspaceContext);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const dialog = useRef(null);
  const [creating, setCreating] = useState(false);
  const orgId = activeWorkspace?.type === "organization" && activeWorkspace.orgId;
  const query = orgId ? "?org=" + encodeURIComponent(orgId) : "";
  const overview = /^\/workspace\/?$/.test(pathname);
  const editing = /^\/workspace\/articles\/(new|[^/]+\/edit)\/?$/.test(pathname);
  const links = [["", "Overview"], ["/articles", "Stories"], ["/media", "Media"], ["/plan", "Plan"]];
  if (orgId) {
    links.push(["/team", "Team"]);
    if (activeWorkspace.role === "OWNER") links.push(["/profile", "Profile"]);
  }

  function choose(id) {
    dialog.current.close();
    switchWorkspace(id ? "organization" : "personal", id);
    if (/^\/workspace\/(team|profile)/.test(pathname)) {
      navigate("/workspace" + (id ? "?org=" + id : ""));
    }
  }

  return <div className="writer-shell">
    <a href="#workspace-content" className="sr-only focus:not-sr-only">Skip to content</a>
    <header className="writer-bar">
      <div className="writer-wrap">
        <Link to="/" aria-label="8bloggen home" className="flex items-center gap-2 font-editorial text-xl">
          <img src={logo} alt="8bloggen" className="h-10 w-auto" />
        </Link>
        <nav aria-label="Workspace">
          {links.map(([path, label]) => <NavLink key={label} end={!path} to={"/workspace" + path + query}>{label}</NavLink>)}
        </nav>
        <div className="flex min-w-0 items-center gap-3">
          {!overview && !editing && !/^\/workspace\/articles\/?$/.test(pathname) && <Link className="home-button" to={"/workspace/articles/new" + query}><FiEdit3 /> Write</Link>}
          <button className="writer-switch" onClick={() => dialog.current.showModal()} aria-haspopup="dialog">
            <span className="truncate">{orgId ? activeWorkspace.org?.name || "Organization" : user?.name || "Account"}</span>
            <FiChevronDown className="shrink-0" />
          </button>
        </div>
      </div>
    </header>
    <dialog ref={dialog} className="writer-dialog" aria-labelledby="workspace-menu-title">
      <div className="flex items-center justify-between">
        <h2 id="workspace-menu-title" className="font-editorial text-2xl">Workspaces</h2>
        <button aria-label="Close" onClick={() => dialog.current.close()}><FiX size={20} /></button>
      </div>
      <button aria-pressed={!orgId} onClick={() => choose(null)}>Personal</button>
      {organizations.map(org => <button key={org._id} aria-pressed={orgId === org._id}
        onClick={() => choose(org._id)}>{org.name}</button>)}
      <button onClick={() => { dialog.current.close(); setCreating(true); }}>+ Create organization</button>
      <hr className="my-2 border-[#d2ddd2]" />
      <Link to="/">View site</Link>
      {(user?.role === "admin" || user?.isAdmin || user?.role === "moderator") && <Link to="/internal">Dashboard</Link>}
      <button onClick={() => { logout(); navigate("/login"); }}>Sign out</button>
    </dialog>
    <main id="workspace-content" tabIndex={-1} className={overview ? "" : "writer-wrap writer-page" + (editing ? " writer-editor" : "")}>
      {children}
    </main>
    <CreateOrganizationModal isOpen={creating} onClose={() => setCreating(false)}
      onCreated={org => {
        navigate("/workspace?org=" + org._id);
        refreshOrganizations();
      }} />
  </div>;
}

import React, { useContext } from "react";
import { Link } from "react-router-dom";
import { FiArrowRight } from "react-icons/fi";
import { AuthContext } from "../../context/AuthContext";
import InternalModeratorLayout from "../../components/layout/InternalModeratorLayout";
import { adminSections } from "../../components/layout/adminSections";
import SEO from "../../components/common/SEO";

export default function InternalLandingPage() {
  const { user } = useContext(AuthContext);
  const sections = adminSections(user);
  return <InternalModeratorLayout>
    <SEO title="Dashboard | 8bloggen" noindex />
    <div className="border-b border-[#d2ddd2] bg-[#edf4ee]">
      <div className="desk-wrap flex flex-wrap items-center justify-between gap-4 py-7 sm:py-12">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-[#004c41]">
            {user?.isAdmin || user?.role === "admin" ? "Administration" : "Moderation"}
          </p>
          <h1>Dashboard</h1>
        </div>
        <Link className="home-button min-h-11" to="/workspace">My workspace <FiArrowRight /></Link>
      </div>
    </div>
    <nav aria-label="Dashboard shortcuts" className="desk-wrap grid gap-3 py-6 sm:grid-cols-2 sm:gap-5 sm:py-10 lg:grid-cols-3">
      {sections.map(section =>
        <Link key={section.path} to={"/internal/" + section.path} className="admin-desk-card">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#edf4ee]"><section.icon size={21} /></span>
          <span className="min-w-0">
            <strong className="block font-editorial text-xl font-medium">{section.title}</strong>
            <span className="text-sm text-[#506274]">{section.detail}</span>
          </span>
          <FiArrowRight className="ml-auto shrink-0" />
        </Link>
      )}
    </nav>
  </InternalModeratorLayout>;
}

import React, { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowRight, FiEdit3 } from "react-icons/fi";
import { AuthContext } from "../../context/AuthContext";
import { WorkspaceContext } from "../../context/WorkspaceContext";
import { getMyArticles } from "../../features/articles/api/articleApi";
import ArticleStatusBadge from "../../features/articles/components/ArticleStatusBadge";
import "../public/ReferenceHome.css";

const dates = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

export default function WorkspaceOverview() {
  const { user } = useContext(AuthContext);
  const { activeWorkspace } = useContext(WorkspaceContext);
  const orgId = activeWorkspace?.type === "organization" ? activeWorkspace.orgId : null;
  const organization = activeWorkspace?.org;
  const orgQuery = orgId ? "org=" + encodeURIComponent(orgId) : "";
  const workspaceUrl = path => orgQuery ? path + "?" + orgQuery : path;
  const listUrl = status => "/workspace/articles?status=" + status + (orgQuery ? "&" + orgQuery : "");
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setOverview(null);
    setError(false);
    const params = { page: 1, pageSize: 5 };
    if (orgId) params.organizationId = orgId;
    getMyArticles(params).then(data => {
      if (active) setOverview(data);
    }).catch(() => {
      if (active) setError(true);
    });
    return () => { active = false; };
  }, [orgId, attempt]);

  const count = status => overview ? (overview.counts?.[status] ?? 0) : "—";
  return <div className="voices-home [overflow-wrap:anywhere]">
    <header className="border-y border-[#d2ddd2] bg-[#edf4ee] px-5 py-6 sm:px-8 sm:py-9">
      <div className="mx-auto flex max-w-4xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <span className="home-kicker">{orgId ? "Organization workspace" : "Contributor workspace"}</span>
          <h1 className="mb-0!">{orgId ? organization?.name || "Organization" : "Your stories"}</h1>
          <p className="mt-2 text-sm">{orgId ? [activeWorkspace.role,
            organization?.verificationStatus === "VERIFIED" && "Verified organization",
            organization?.verificationStatus === "PENDING" && "Verification pending"].filter(Boolean).join(" · ") : user?.name}</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Link className="home-button min-h-12 w-full justify-center sm:w-auto" to={workspaceUrl("/workspace/articles/new")}>
            <FiEdit3 aria-hidden="true" /> Write a story
          </Link>
          {orgId && <Link className="text-sm text-[#004c41] underline" to={workspaceUrl("/workspace/team")}>View team</Link>}
        </div>
      </div>
    </header>
    <div className="mx-auto max-w-[calc(56rem+2.5rem)] px-5 py-6 sm:py-8">
      <nav aria-label="Stories by status">
        <div className="grid grid-cols-2 gap-3">
          {[["DRAFT", "Drafts"], ["PUBLISHED", "Published stories"]].map(([status, label]) =>
            <Link key={status} to={listUrl(status.toLowerCase())}
              className="rounded-md border border-[#d2ddd2] bg-[#fffefa] p-4 sm:p-5 hover:border-[#004c41]">
              <span className="flex items-center justify-between gap-2 text-sm font-semibold text-[#004c41]">
                {label}<FiArrowRight className="shrink-0" aria-hidden="true" />
              </span>
              <span className="mt-2 block font-editorial text-3xl leading-none">{count(status)}</span>
            </Link>)}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-5 text-sm text-[#004c41]">
          <Link className="inline-flex min-h-11 items-center" to={listUrl("submitted")}>Submitted ({count("SUBMITTED")})</Link>
          <Link className="inline-flex min-h-11 items-center" to={listUrl("needs_changes")}>Changes requested ({count("NEEDS_CHANGES")})</Link>
        </div>
      </nav>
      <section aria-labelledby="recent-stories" className="mt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#d2ddd2] pb-3">
          <h2 id="recent-stories">Recent stories</h2>
          <Link className="text-sm text-[#004c41] underline underline-offset-4" to={workspaceUrl("/workspace/articles")}>View all stories</Link>
        </div>
        {error ? <div className="py-4"><p role="alert">Your stories couldn’t be loaded.</p>
          <button className="mt-2 text-[#004c41] underline" onClick={() => setAttempt(attempt + 1)}>Try again</button></div>
          : !overview ? <p role="status" className="py-4">Loading stories…</p>
          : !overview.articles?.length ? <p className="py-5">Your first draft will appear here when you save it.</p>
          : <ul className="divide-y divide-[#d2ddd2]">{overview.articles.map(article => (
            <li key={article._id} className="py-4">
              <div className="flex flex-wrap items-center gap-2 text-sm text-[#506274]">
                <ArticleStatusBadge status={article.status} size="sm" />{article.categoryId?.name}
              </div>
              <h3 className="mt-2"><Link to={workspaceUrl(`/workspace/articles/${article._id}/edit`)}>
                {article.currentRevisionId?.title || article.slug || "Untitled draft"}
              </Link></h3>
              <div className="mt-1 flex flex-wrap gap-x-4 text-sm text-[#506274]">
                {Number.isFinite(Date.parse(article.updatedAt)) && <time dateTime={article.updatedAt}>Updated {dates.format(new Date(article.updatedAt))}</time>}
                {article.status === "PUBLISHED" && article.slug && <Link className="text-[#004c41] underline" to={`/articles/${article.slug}`}>Read published story</Link>}
              </div>
            </li>))}</ul>}
      </section>
      <details className="mt-5 border-t border-[#d2ddd2] py-3 text-sm">
        <summary className="w-fit cursor-pointer py-2 font-semibold text-[#004c41]">Submission guidelines</summary>
        <p className="mt-1 max-w-[65ch]">Choose a category, write in a neutral tone, and include at least two verifiable sources. Documented oral testimony can be used as a source.</p>
      </details>
    </div>
  </div>;
}

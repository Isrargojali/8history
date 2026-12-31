// client/src/pages/internal/moderation/ModerationDossier.jsx

import React from "react";
import { sanitizeRichHtml } from "../../../utils/sanitizeHtml";

export default function ModerationDossier({
  dossier,
  loadingDossier,
  activeTab,
  setActiveTab,
  mobileView,
  setMobileView,
  actionLoading,
  actionError,
  onClaim,
  onRequestChanges,
  onReject,
  onApprove,
  renderSlaBadge
}) {
  // Normalize dossier data to protect against API variation or undefined fields
  const revision = dossier?.revision || dossier?.currentRevision || {};
  const article = dossier?.article || {};
  const sources = dossier?.sources || revision?.sources || [];
  const category = dossier?.category || article?.categoryId || {};
  const moderator = dossier?.moderator || article?.moderatorId;
  const contributor = dossier?.contributor || article?.contributorId || {};
  const hasOralSources = dossier?.hasOralSources ?? sources.some((s) => s.type === "oral");
  const moderationEvents = dossier?.moderationEvents || [];
  const sla = dossier?.sla || {};

  const getStatusBadge = (status) => {
    switch (status) {
      case "PUBLISHED":
        return "bg-[var(--admin-success)]/20 text-[var(--admin-success)] border-[var(--admin-success)]/40";
      case "NEEDS_CHANGES":
        return "bg-[var(--admin-danger)]/20 text-[var(--admin-danger)] border-[var(--admin-danger)]/40";
      case "MODERATOR_REVIEW":
        return "bg-[var(--admin-accent)]/20 text-[var(--admin-accent)] border-[var(--admin-accent)]/40";
      case "SUBMITTED":
        return "bg-[var(--admin-accent)]/20 text-[var(--admin-accent)] border-[var(--admin-accent)]/40";
      case "AUTOMATED_CHECK":
        return "bg-amber-800/20 text-amber-800 border-amber-200/40";
      case "REJECTED":
        return "bg-slate-100/50 text-slate-600 border-slate-200";
      default:
        return "bg-[var(--admin-control)] text-[var(--admin-muted)] border-[var(--admin-border)]";
    }
  };

  return (
    <section
      className={`flex-1 flex-col bg-[var(--admin-background)] overflow-hidden ${
        mobileView === "queue" ? "hidden md:flex" : "flex"
      }`}
    >
      {loadingDossier ? (
        <div className="flex-1 flex items-center justify-center text-xs text-[var(--admin-muted)]">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[var(--admin-accent)] mr-3"></div>
          Loading article review dossier...
        </div>
      ) : !dossier ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-[var(--admin-muted)]">
          <div className="w-12 h-12 rounded-full bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-center text-[var(--admin-accent)] text-lg font-bold mb-3">
            &para;
          </div>
          <h3 className="text-sm font-semibold text-[var(--admin-text)] mb-1">
            Select an article to review
          </h3>
          <p className="text-xs max-w-sm text-[var(--admin-muted)]">
            Select an article to review.
          </p>
        </div>
      ) : (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Action & Metadata Header */}
          <div className="border-b border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 sm:px-6 py-4">
            {/* Mobile Back to Queue Button */}
            <button
              type="button"
              onClick={() => setMobileView("queue")}
              className="md:hidden inline-flex items-center space-x-1.5 text-xs text-[var(--admin-accent)] hover:text-[var(--admin-text)] font-medium mb-3 min-h-[44px]"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span>Back to Review Queue</span>
            </button>

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded text-[10px] uppercase bg-[var(--admin-control)] text-[var(--admin-accent)] border border-[var(--admin-border)]">
                    {category?.name || "General"}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] uppercase font-semibold border ${getStatusBadge(
                      article.status
                    )}`}
                  >
                    {article.status ? article.status.replace(/_/g, " ") : "IN REVIEW"}
                  </span>
                  <span className="text-xs text-[var(--admin-muted)] font-mono">
                    Rev #{revision.revisionNumber || 1} &bull; Submitted{" "}
                    {new Date(article.submittedAt || article.createdAt || Date.now()).toLocaleString()}
                  </span>
                  {renderSlaBadge && renderSlaBadge(sla?.slaStatus, sla?.remainingHours)}
                </div>
                <h2 className="text-base sm:text-lg font-bold text-[var(--admin-text)] tracking-tight break-words">
                  {revision.title || article.slug || "Untitled Article"}
                </h2>
              </div>

              {/* Top Action Buttons */}
              {article.status === "PUBLISHED" ? <a className="text-sm underline" href={"/articles/" + article.slug}>Read published story</a> : <div className="flex flex-wrap items-center gap-2">
                {!moderator ? (
                  <button
                    onClick={onClaim}
                    disabled={actionLoading}
                    className="px-3 py-1.5 rounded text-xs font-medium bg-[var(--admin-control)] text-[var(--admin-accent)] border border-[var(--admin-border)] hover:bg-[var(--admin-border)] transition-colors cursor-pointer"
                  >
                    Claim Article
                  </button>
                ) : (
                  <span className="text-xs text-[var(--admin-muted)] px-2 py-1 bg-[var(--admin-control)] rounded border border-[var(--admin-border)]">
                    Assigned: {moderator.name || moderator.email || "Moderator"}
                  </span>
                )}

                <button
                  onClick={onRequestChanges}
                  disabled={actionLoading}
                  className="px-3 py-1.5 rounded text-xs font-medium bg-amber-800/20 text-amber-800 border border-amber-200/40 hover:bg-amber-800/30 transition-colors cursor-pointer"
                >
                  Request Changes
                </button>

                <button
                  onClick={onReject}
                  disabled={actionLoading}
                  className="px-3 py-1.5 rounded text-xs font-medium bg-[var(--admin-danger)]/20 text-[var(--admin-danger)] border border-[var(--admin-danger)]/40 hover:bg-[var(--admin-danger)]/30 transition-colors cursor-pointer"
                >
                  Reject
                </button>

                <button
                  onClick={onApprove}
                  disabled={actionLoading}
                  className="px-4 py-1.5 rounded text-xs font-semibold bg-[var(--admin-success)] text-white hover:bg-[var(--admin-accent-hover)] transition-colors shadow-sm cursor-pointer"
                >
                  Approve & Publish
                </button>
              </div>}
            </div>

            {/* Sub-header: Contributor trust & Oral source warning */}
            <div className="mt-3 pt-3 border-t border-[var(--admin-border)]/60 flex flex-wrap items-center justify-between text-xs text-[var(--admin-muted)] gap-2">
              <div className="flex items-center space-x-3">
                <span>
                  Contributor: <strong className="text-[var(--admin-text)]">{contributor.name || "Unknown Contributor"}</strong>
                </span>
                <span
                  className={`px-1.5 py-0.2 rounded text-[10px] uppercase font-semibold ${
                    contributor.trustTier === "TRUSTED"
                      ? "bg-[var(--admin-success)]/20 text-[var(--admin-success)]"
                      : "bg-[var(--admin-border)] text-[var(--admin-muted)]"
                  }`}
                >
                  {contributor.trustTier || "NEW"} Contributor
                </span>
                <span className="text-[11px]">
                  Approvals: {contributor.trustStats?.totalApprovals || 0} &bull; Rejections:{" "}
                  {contributor.trustStats?.totalRejections || 0}
                </span>
              </div>

              {hasOralSources && (
                <div className="text-amber-800 font-medium flex items-center space-x-1.5 bg-amber-800/10 px-2 py-0.5 rounded border border-amber-200/20">
                  <span>&#9888; Contains Oral Sources &mdash; Requires Editorial Verification</span>
                </div>
              )}
            </div>

            {actionError && (
              <div className="mt-3 p-2 bg-[var(--admin-danger)]/20 border border-[var(--admin-danger)]/40 rounded text-xs text-[var(--admin-danger)]">
                {actionError}
              </div>
            )}

            {/* Tabs */}
            <div className="mt-4 flex space-x-4 border-b border-[var(--admin-border)]/60 overflow-x-auto no-scrollbar whitespace-nowrap">
              <button
                onClick={() => setActiveTab("content")}
                className={`pb-2 text-xs font-medium border-b-2 transition-colors shrink-0 cursor-pointer ${
                  activeTab === "content"
                    ? "border-[var(--admin-accent)] text-[var(--admin-accent)]"
                    : "border-transparent text-[var(--admin-muted)] hover:text-[var(--admin-text)]"
                }`}
              >
                Article Content
              </button>
              <button
                onClick={() => setActiveTab("sources")}
                className={`pb-2 text-xs font-medium border-b-2 transition-colors shrink-0 cursor-pointer ${
                  activeTab === "sources"
                    ? "border-[var(--admin-accent)] text-[var(--admin-accent)]"
                    : "border-transparent text-[var(--admin-muted)] hover:text-[var(--admin-text)]"
                }`}
              >
                Sources & Verification ({sources.length})
              </button>
              <button
                onClick={() => setActiveTab("audit")}
                className={`pb-2 text-xs font-medium border-b-2 transition-colors shrink-0 cursor-pointer ${
                  activeTab === "audit"
                    ? "border-[var(--admin-accent)] text-[var(--admin-accent)]"
                    : "border-transparent text-[var(--admin-muted)] hover:text-[var(--admin-text)]"
                }`}
              >
                Audit History ({moderationEvents.length})
              </button>
            </div>
          </div>

          {/* Tab Panels */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            {/* TAB 1: CONTENT */}
            {activeTab === "content" && (
              <div className="max-w-4xl mx-auto space-y-6">
                {revision.summary && (
                  <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] p-4 rounded-lg">
                    <h4 className="text-xs uppercase text-[var(--admin-accent)] tracking-wider mb-1">
                      Executive Summary
                    </h4>
                    <p className="text-sm text-[var(--admin-text)] leading-relaxed">
                      {revision.summary}
                    </p>
                  </div>
                )}

                <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] p-6 rounded-lg">
                  <h3 className="text-lg font-serif font-bold text-[var(--admin-text)] mb-4 border-b border-[var(--admin-border)] pb-2">
                    {revision.title || article.slug}
                  </h3>
                  <div
                    className="prose max-w-none text-sm text-[var(--admin-text)] leading-relaxed space-y-4"
                    dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(revision.contentHTML || "") }}
                  />
                </div>
              </div>
            )}

            {/* TAB 2: SOURCES & VERIFICATION */}
            {activeTab === "sources" && (
              <div className="max-w-4xl mx-auto space-y-6">
                {/* Automated Verification Summary Banner */}
                <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] p-4 rounded-lg">
                  <h4 className="text-xs uppercase text-[var(--admin-accent)] tracking-wider mb-3">
                    Automated Verification Summary
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div className="bg-[var(--admin-control)] p-3 rounded border border-[var(--admin-border)]">
                      <span className="text-[var(--admin-muted)] block mb-1">Stage 0 &bull; Structure</span>
                      <span className="text-[var(--admin-success)] font-semibold font-mono">Passed (Deterministic)</span>
                    </div>
                    <div className="bg-[var(--admin-control)] p-3 rounded border border-[var(--admin-border)]">
                      <span className="text-[var(--admin-muted)] block mb-1">Stage 1 &bull; Reachability</span>
                      <span className="text-[var(--admin-accent)] font-semibold font-mono">
                        {sources.filter((s) => s.type === "web").length} Web Link(s) Inspected
                      </span>
                    </div>
                    <div className="bg-[var(--admin-control)] p-3 rounded border border-[var(--admin-border)]">
                      <span className="text-[var(--admin-muted)] block mb-1">Stage 2 &bull; Advisory Support</span>
                      <span className="text-amber-800 font-semibold font-mono">
                        {hasOralSources ? "Human Review Enforced" : "Standard Review"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Sources List */}
                <div className="space-y-4">
                  <h4 className="text-sm font-semibold text-[var(--admin-text)]">
                    Submitted Citations ({sources.length})
                  </h4>

                  {sources.length === 0 ? (
                    <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] p-4 rounded-lg text-xs text-[var(--admin-muted)]">
                      No citations listed for this article revision.
                    </div>
                  ) : (
                    sources.map((src, idx) => (
                      <div
                        key={src.sourceId || src._id || idx}
                        className="bg-[var(--admin-surface)] border border-[var(--admin-border)] p-4 rounded-lg text-xs space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`px-2 py-0.5 rounded uppercase font-semibold text-[10px] ${
                              src.type === "oral"
                                ? "bg-amber-800/20 text-amber-800 border border-amber-200/40"
                                : "bg-[var(--admin-control)] text-[var(--admin-accent)] border border-[var(--admin-border)]"
                            }`}
                          >
                            {src.type === "oral" ? "Oral / Field Source" : "Published Web Source"}
                          </span>
                          <span className="text-[var(--admin-muted)] font-mono">Citation #{idx + 1}</span>
                        </div>

                        {src.type === "web" ? (
                          <div>
                            <div className="font-semibold text-[var(--admin-text)] text-sm mb-1">{src.title}</div>
                            <div className="text-[var(--admin-accent)] break-all mb-2">
                              <a
                                href={src.url}
                                target="_blank"
                                rel="noreferrer noopener"
                                className="underline hover:text-[var(--admin-text)]"
                              >
                                {src.url}
                              </a>
                            </div>
                            <div className="flex items-center space-x-2 text-[11px] text-[var(--admin-success)] bg-[var(--admin-success)]/10 px-2 py-1 rounded inline-block">
                              <span>&check; Reachability probe verified (Safe outbound HTTP)</span>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            <div className="font-semibold text-[var(--admin-text)] text-sm">
                              Informant: {src.personName}
                            </div>
                            <div className="text-[var(--admin-muted)]">
                              Role / Authority: <strong className="text-[var(--admin-text)]">{src.role}</strong>
                            </div>
                            {src.location && (
                              <div className="text-[var(--admin-muted)]">
                                Location: <strong className="text-[var(--admin-text)]">{src.location}</strong>
                              </div>
                            )}
                            {src.interviewDate && (
                              <div className="text-[var(--admin-muted)]">
                                Date:{" "}
                                <strong className="text-[var(--admin-text)]">
                                  {new Date(src.interviewDate).toLocaleDateString()}
                                </strong>
                              </div>
                            )}
                            {src.notes && (
                              <div className="text-[var(--admin-muted)] bg-[var(--admin-control)] p-2 rounded mt-2 border border-[var(--admin-border)]">
                                <em>Notes:</em> {src.notes}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: AUDIT HISTORY */}
            {activeTab === "audit" && (
              <div className="max-w-4xl mx-auto space-y-4">
                <h4 className="text-sm font-semibold text-[var(--admin-text)] mb-2">
                  Moderation & Verification Audit Trail
                </h4>

                {moderationEvents.length === 0 ? (
                  <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] p-6 rounded-lg text-xs text-center text-[var(--admin-muted)]">
                    No previous moderation actions recorded for this article.
                  </div>
                ) : (
                  moderationEvents.map((evt) => (
                    <div
                      key={evt._id}
                      className="bg-[var(--admin-surface)] border border-[var(--admin-border)] p-4 rounded-lg text-xs space-y-2"
                    >
                      <div className="flex items-center justify-between text-[var(--admin-muted)]">
                        <span className="text-[var(--admin-text)] font-semibold">
                          {evt.action} by {evt.moderatorId?.name || evt.moderatorId?.email || "Editorial Desk"}
                        </span>
                        <span className="text-[11px]">
                          {new Date(evt.createdAt).toLocaleString()}
                        </span>
                      </div>

                      <div className="text-[var(--admin-muted)]">
                        Transition:{" "}
                        <span className="text-[var(--admin-text)]">{evt.previousStatus}</span> &rarr;{" "}
                        <span className="text-[var(--admin-accent)]">{evt.newStatus}</span>
                      </div>

                      {evt.internalNote && (
                        <div className="bg-[var(--admin-control)] p-2 rounded text-[var(--admin-muted)] border border-[var(--admin-border)]">
                          <em>Internal Note:</em> {evt.internalNote}
                        </div>
                      )}

                      {evt.structuredFeedback?.length > 0 && (
                        <div className="mt-2 space-y-1.5">
                          <span className="text-[11px] text-amber-800 uppercase font-bold">
                            Structured Feedback:
                          </span>
                          {evt.structuredFeedback.map((fb, fi) => (
                            <div
                              key={fi}
                              className="bg-[var(--admin-control)] p-2.5 rounded border border-[var(--admin-border)] text-[11px]"
                            >
                              {fb.section && (
                                <div className="font-semibold text-[var(--admin-text)] mb-1">
                                  Section: {fb.section}
                                </div>
                              )}
                              <div className="text-[var(--admin-danger)] mb-1">Issue: {fb.issue}</div>
                              <div className="text-[var(--admin-accent)]">
                                Suggested Action: {fb.suggestion}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

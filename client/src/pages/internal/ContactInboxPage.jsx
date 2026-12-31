// client/src/pages/internal/ContactInboxPage.jsx

import React, { useState, useEffect, useCallback } from "react";
import axios from "../../api/axios";
import SEO from "../../components/common/SEO";
import Pagination from "../../components/common/Pagination";
import {
  FaInbox,
  FaEnvelope,
  FaCheckCircle,
  FaArchive,
  FaUndo,
  FaExternalLinkAlt,
  FaSpinner,
  FaFilter,
  FaArrowLeft,
  FaExclamationCircle,
  FaRegClock,
  FaUser
} from "react-icons/fa";

const STATUS_BADGES = {
  UNREAD: {
    label: "Unread",
    bg: "bg-teal-50/80 text-[var(--admin-accent)] border-[var(--admin-accent)]/30",
    dot: "bg-[var(--admin-accent)]"
  },
  READ: {
    label: "Read",
    bg: "bg-slate-100 text-slate-600 border-slate-200",
    dot: "bg-slate-400"
  },
  RESOLVED: {
    label: "Resolved",
    bg: "bg-emerald-50/80 text-emerald-800 border-emerald-200/40",
    dot: "bg-emerald-400"
  },
  ARCHIVED: {
    label: "Archived",
    bg: "bg-slate-100/80 text-slate-600 border-slate-200/40",
    dot: "bg-zinc-500"
  }
};

const REASON_OPTIONS = [
  { value: "all", label: "All Reasons" },
  { value: "General enquiry", label: "General enquiry" },
  { value: "Article correction", label: "Article correction" },
  { value: "Contribution help", label: "Contribution help" },
  { value: "Organization enquiry", label: "Organization enquiry" },
  { value: "Technical issue", label: "Technical issue" }
];

export default function ContactInboxPage() {

  // Data states
  const [messages, setMessages] = useState([]);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Filter & Pagination states
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [reasonFilter, setReasonFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Mobile view state: false = show list, true = show detail on mobile
  const [showMobileDetail, setShowMobileDetail] = useState(false);

  // Fetch list of messages
  const fetchMessages = useCallback(async (selectFirst = false) => {
    setLoading(true);
    setError("");
    try {
      const params = {
        page,
        pageSize: 15,
        status: statusFilter,
        reason: reasonFilter
      };

      const res = await axios.get("/admin/contact", { params });
      if (res.data?.success) {
        const list = res.data.data || [];
        setMessages(list);
        setTotalPages(res.data.pagination?.totalPages || 1);
        setTotalCount(res.data.pagination?.total || 0);

        // If currently selected message is in list, update it; otherwise select first on desktop if requested
        if (selectFirst && list.length > 0) {
          loadMessageDetail(list[0]._id);
        } else if (selectedMessage) {
          const match = list.find((m) => m._id === selectedMessage._id);
          if (match) {
            setSelectedMessage((prev) => ({ ...prev, status: match.status }));
          }
        }
      }
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load contact messages.");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, reasonFilter]);

  // Initial load
  useEffect(() => {
    fetchMessages(true);
  }, [fetchMessages]);

  // Load full message detail
  const loadMessageDetail = async (id) => {
    setDetailLoading(true);
    setError("");
    try {
      const res = await axios.get(`/admin/contact/${id}`);
      if (res.data?.success) {
        setSelectedMessage(res.data.data);
        setShowMobileDetail(true);
      }
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load message details.");
    } finally {
      setDetailLoading(false);
    }
  };

  // Perform status transition
  const handleStatusChange = async (targetStatus) => {
    if (!selectedMessage?._id) return;
    setActionLoading(true);
    setError("");
    setNotice("");
    try {
      const res = await axios.patch(`/admin/contact/${selectedMessage._id}/status`, {
        status: targetStatus
      });
      if (res.data?.success) {
        const updated = res.data.data;
        setSelectedMessage((prev) => ({
          ...prev,
          status: updated.status,
          lastStatusChangedAt: updated.lastStatusChangedAt
        }));
        // Update item in messages list locally
        setMessages((prevList) =>
          prevList.map((m) =>
            m._id === selectedMessage._id ? { ...m, status: updated.status } : m
          )
        );
        setNotice(`Status updated to ${updated.status}.`);
      }
    } catch (err) {
      setError(err.response?.data?.error || "Failed to update message status.");
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1 flex flex-col">
      <SEO
        title="Contact Inbox — Editorial Operations"
        description="Internal editorial inbox for reader enquiries and article corrections"
        noindex={true}
      />

      {/* Desk Title Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[var(--admin-border)] mb-6">
        <h1>Inbox</h1>

        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={() => fetchMessages(false)}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-[var(--admin-control)] border border-[var(--admin-border)] text-xs font-medium text-[var(--admin-text)] hover:border-[var(--admin-accent)]/50 hover:text-[var(--admin-text)] transition-colors cursor-pointer disabled:opacity-50"
          >
            <FaUndo className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Notice & Error Banners */}
      {notice && (
        <div className="mb-4 p-3 rounded bg-emerald-50/60 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FaCheckCircle className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="text-emerald-800 hover:text-emerald-800 text-sm font-bold ml-4"
          >
            &times;
          </button>
        </div>
      )}

      {error && (
        <div className="mb-4 p-3 rounded bg-rose-50/60 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FaExclamationCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError("")}
            className="text-rose-800 hover:text-rose-800 text-sm font-bold ml-4"
          >
            &times;
          </button>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-lg p-3 sm:p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        {/* Status filter tabs */}
        <div className="flex items-center space-x-1 overflow-x-auto pb-1 sm:pb-0" role="tablist">
          {["ALL", "UNREAD", "READ", "RESOLVED", "ARCHIVED"].map((st) => (
            <button
              key={st}
              type="button"
              role="tab"
              aria-selected={statusFilter === st}
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? "bg-[var(--admin-control)] text-[var(--admin-accent)] border border-[var(--admin-accent)]/40 shadow-sm"
                  : "text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-control)]/50"
              }`}
            >
              {st === "ALL" ? "All" : st.charAt(0) + st.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        {/* Reason dropdown */}
        <div className="flex items-center space-x-2">
          <label htmlFor="reason-filter" className="text-xs text-[var(--admin-muted)] flex items-center gap-1">
            <FaFilter className="w-2.5 h-2.5" />
            <span>Reason:</span>
          </label>
          <select
            id="reason-filter"
            value={reasonFilter}
            onChange={(e) => {
              setReasonFilter(e.target.value);
              setPage(1);
            }}
            className="bg-[var(--admin-control)] border border-[var(--admin-border)] text-[var(--admin-text)] text-xs rounded px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-[var(--admin-accent)] cursor-pointer"
          >
            {REASON_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-[500px]">
        {/* Left Column: Messages List (visible on desktop or when mobile detail is closed) */}
        <div
          className={`lg:col-span-5 flex flex-col bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-lg overflow-hidden ${
            showMobileDetail ? "hidden lg:flex" : "flex"
          }`}
        >
          <div className="p-3.5 border-b border-[var(--admin-border)] bg-[var(--admin-control)]/60 flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--admin-text)] uppercase tracking-wider font-mono">
              Inbox Items ({totalCount})
            </span>
            {loading && <FaSpinner className="w-3.5 h-3.5 animate-spin text-[var(--admin-accent)]" />}
          </div>

          {/* List Content */}
          <div className="flex-1 overflow-y-auto divide-y divide-[var(--admin-border)]" role="list">
            {messages.length === 0 && !loading ? (
              <div className="p-8 text-center text-[var(--admin-muted)]">
                <FaInbox className="w-8 h-8 mx-auto mb-2 opacity-40 text-slate-500" />
                <p className="text-sm font-medium text-slate-600">No messages</p>
                <p className="text-xs text-[var(--admin-muted)] mt-1">
                  Try another filter.
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isSelected = selectedMessage?._id === msg._id;
                const badge = STATUS_BADGES[msg.status] || STATUS_BADGES.UNREAD;

                return (
                  <button
                    key={msg._id}
                    type="button"
                    onClick={() => loadMessageDetail(msg._id)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer flex flex-col gap-2 ${
                      isSelected
                        ? "bg-[var(--admin-control)] border-l-4 border-l-[var(--admin-accent)]"
                        : "hover:bg-[var(--admin-control)]/40 border-l-4 border-l-transparent"
                    }`}
                    role="listitem"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-[var(--admin-text)] truncate">
                        {msg.name}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-medium border ${badge.bg}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                        {badge.label}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-[var(--admin-muted)]">
                      <span className="truncate max-w-[180px]">{msg.email}</span>
                      <span className="text-[11px] shrink-0">
                        {formatDate(msg.createdAt).split(",")[0]}
                      </span>
                    </div>

                    <div className="text-xs text-[var(--admin-accent)] bg-[var(--admin-control)] border border-[var(--admin-border)] px-2 py-0.5 rounded w-fit">
                      {msg.reason}
                    </div>

                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed mt-0.5">
                      {msg.messagePreview}
                    </p>
                  </button>
                );
              })
            )}
          </div>

          {/* Pagination */}
          <div className="p-2 border-t border-[var(--admin-border)] bg-[var(--admin-surface)]">
            <Pagination
              page={page}
              totalPages={totalPages}
              total={totalCount}
              itemLabel="messages"
              onPageChange={(newPage) => setPage(newPage)}
              className="border-none py-2 text-xs text-slate-600"
            />
          </div>
        </div>

        {/* Right Column: Message Detail Panel (visible on desktop or when mobile detail is open) */}
        <div
          className={`lg:col-span-7 flex flex-col bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-lg overflow-hidden ${
            showMobileDetail ? "flex" : "hidden lg:flex"
          }`}
        >
          {detailLoading ? (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-[var(--admin-muted)]">
              <FaSpinner className="w-8 h-8 animate-spin text-[var(--admin-accent)] mb-3" />
              <p className="text-xs font-mono">Loading message details...</p>
            </div>
          ) : selectedMessage ? (
            <div className="flex-1 flex flex-col">
              {/* Detail Header */}
              <div className="p-4 sm:p-6 border-b border-[var(--admin-border)] bg-[var(--admin-control)]/40">
                {/* Mobile Back Button */}
                <button
                  type="button"
                  onClick={() => setShowMobileDetail(false)}
                  className="lg:hidden inline-flex items-center gap-1.5 text-xs text-[var(--admin-accent)] hover:underline mb-3 cursor-pointer"
                >
                  <FaArrowLeft className="w-3 h-3" />
                  <span>Back to inbox list</span>
                </button>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold text-[var(--admin-text)] tracking-tight flex items-center gap-2">
                      <FaUser className="w-4 h-4 text-[var(--admin-accent)]" />
                      <span>{selectedMessage.name}</span>
                    </h2>
                    <a
                      href={`mailto:${selectedMessage.email}`}
                      className="text-xs text-[var(--admin-accent)] hover:underline inline-flex items-center gap-1.5 mt-1"
                    >
                      <FaEnvelope className="w-3 h-3" />
                      <span>{selectedMessage.email}</span>
                    </a>
                  </div>

                  {/* Status Badge */}
                  <div>
                    {(() => {
                      const badge =
                        STATUS_BADGES[selectedMessage.status] || STATUS_BADGES.UNREAD;
                      return (
                        <span
                          className={`inline-flex items-center gap-2 px-3 py-1 rounded text-xs font-medium border ${badge.bg}`}
                        >
                          <span className={`w-2 h-2 rounded-full ${badge.dot}`} />
                          <span>Status: {badge.label}</span>
                        </span>
                      );
                    })()}
                  </div>
                </div>

                {/* Metadata Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 pt-4 border-t border-[var(--admin-border)] text-xs text-[var(--admin-muted)]">
                  <div>
                    <span className="text-slate-600 block">Enquiry Reason:</span>
                    <span className="text-[var(--admin-text)] font-medium">{selectedMessage.reason}</span>
                  </div>
                  <div>
                    <span className="text-slate-600 block">Received:</span>
                    <span className="text-[var(--admin-text)] font-medium flex items-center gap-1">
                      <FaRegClock className="w-3 h-3 text-slate-600" />
                      {formatDate(selectedMessage.createdAt)}
                    </span>
                  </div>
                </div>

                {/* Article Link if present */}
                {selectedMessage.articleUrl && (
                  <div className="mt-3 pt-3 border-t border-[var(--admin-border)] text-xs">
                    <span className="text-slate-600 block mb-1">
                      Referenced Article URL:
                    </span>
                    <a
                      href={selectedMessage.articleUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[var(--admin-accent)] hover:text-[var(--admin-text)] break-all transition-colors font-mono"
                    >
                      <span>{selectedMessage.articleUrl}</span>
                      <FaExternalLinkAlt className="w-3 h-3 shrink-0" />
                    </a>
                  </div>
                )}
              </div>

              {/* Message Body (Rendered as Safe Plain Text with line breaks preserved) */}
              <div className="p-4 sm:p-6 flex-1 overflow-y-auto bg-[var(--admin-background)]/50">
                <span className="text-[11px] uppercase text-[var(--admin-muted)] tracking-wider block mb-2">
                  Message Narrative:
                </span>
                <div className="bg-[var(--admin-control)] border border-[var(--admin-border)] rounded-lg p-4 sm:p-5 text-sm text-slate-600 leading-relaxed font-sans whitespace-pre-wrap break-words">
                  {selectedMessage.message}
                </div>
              </div>

              {/* Status Action Controls */}
              <div className="p-4 sm:p-5 border-t border-[var(--admin-border)] bg-[var(--admin-surface)] flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-[var(--admin-muted)] font-mono">
                  {actionLoading ? (
                    <span className="inline-flex items-center gap-1.5 text-[var(--admin-accent)]">
                      <FaSpinner className="w-3 h-3 animate-spin" />
                      <span>Updating state...</span>
                    </span>
                  ) : (
                    <span>Actions for authorized staff</span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* UNREAD state options */}
                  {selectedMessage.status === "UNREAD" && (
                    <>
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleStatusChange("READ")}
                        className="px-3.5 py-1.5 rounded bg-[var(--admin-control)] border border-[var(--admin-border)] hover:border-[var(--admin-accent)] text-xs font-medium text-[var(--admin-text)] transition-colors cursor-pointer"
                      >
                        Mark as Read
                      </button>
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleStatusChange("RESOLVED")}
                        className="px-3.5 py-1.5 rounded bg-emerald-50 border border-emerald-200 hover:bg-emerald-50 text-xs font-medium text-emerald-800 transition-colors cursor-pointer"
                      >
                        Resolve
                      </button>
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleStatusChange("ARCHIVED")}
                        className="px-3.5 py-1.5 rounded bg-slate-100 border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-600 transition-colors cursor-pointer"
                      >
                        Archive
                      </button>
                    </>
                  )}

                  {/* READ state options */}
                  {selectedMessage.status === "READ" && (
                    <>
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleStatusChange("UNREAD")}
                        className="px-3 py-1.5 rounded bg-[var(--admin-control)] border border-[var(--admin-border)] hover:bg-[var(--admin-surface-raised)] text-xs font-medium text-[var(--admin-muted)] transition-colors cursor-pointer"
                      >
                        Mark as Unread
                      </button>
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleStatusChange("RESOLVED")}
                        className="px-3.5 py-1.5 rounded bg-emerald-50 border border-emerald-200 hover:bg-emerald-50 text-xs font-medium text-emerald-800 transition-colors cursor-pointer"
                      >
                        Resolve
                      </button>
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleStatusChange("ARCHIVED")}
                        className="px-3.5 py-1.5 rounded bg-slate-100 border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-600 transition-colors cursor-pointer"
                      >
                        Archive
                      </button>
                    </>
                  )}

                  {/* RESOLVED state options */}
                  {selectedMessage.status === "RESOLVED" && (
                    <>
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleStatusChange("READ")}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[var(--admin-control)] border border-[var(--admin-border)] hover:border-[var(--admin-accent)] text-xs font-medium text-[var(--admin-text)] transition-colors cursor-pointer"
                      >
                        <FaUndo className="w-2.5 h-2.5" />
                        <span>Reopen Inquiry</span>
                      </button>
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleStatusChange("ARCHIVED")}
                        className="px-3.5 py-1.5 rounded bg-slate-100 border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-600 transition-colors cursor-pointer"
                      >
                        Archive
                      </button>
                    </>
                  )}

                  {/* ARCHIVED state options */}
                  {selectedMessage.status === "ARCHIVED" && (
                    <>
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleStatusChange("READ")}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[var(--admin-control)] border border-[var(--admin-border)] hover:border-[var(--admin-accent)] text-xs font-medium text-[var(--admin-text)] transition-colors cursor-pointer"
                      >
                        <FaUndo className="w-2.5 h-2.5" />
                        <span>Unarchive to Read</span>
                      </button>
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleStatusChange("RESOLVED")}
                        className="px-3.5 py-1.5 rounded bg-emerald-50 border border-emerald-200 hover:bg-emerald-50 text-xs font-medium text-emerald-800 transition-colors cursor-pointer"
                      >
                        Mark Resolved
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-[var(--admin-muted)]">
              <FaInbox className="w-10 h-10 mb-3 opacity-30 text-slate-500" />
              <p className="text-sm font-medium text-slate-600">Select a message from the list</p>
              <p className="text-xs text-[var(--admin-muted)] mt-1">
                Select a message to read it.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// client/src/pages/internal/OrganizationsQueuePage.jsx

import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  getAdminOrganizations,
  getAdminOrganizationById,
  adminVerifyOrganization,
  adminRejectOrganizationVerification,
  adminSuspendOrganization,
  adminRestoreOrganization
} from "../../features/organizations/api/organizationApi";
import {
  FaBuilding,
  FaCheckCircle,
  FaTimesCircle,
  FaExclamationTriangle,
  FaBan,
  FaUndo,
  FaExternalLinkAlt,
  FaUsers,
  FaFileAlt,
  FaCalendarAlt,
  FaSearch,
  FaShieldAlt,
  FaHistory
} from "react-icons/fa";

const FILTER_TABS = [
  { key: "ALL", label: "All" },
  { key: "PENDING", label: "Pending" },
  { key: "VERIFIED", label: "Verified" },
  { key: "REJECTED", label: "Rejected" },
  { key: "SUSPENDED", label: "Suspended" }
];

export default function OrganizationsQueuePage() {
  const { orgId: routeOrgId } = useParams();
  const navigate = useNavigate();

  // List state
  const [organizations, setOrganizations] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [filterTab, setFilterTab] = useState("PENDING");
  const [searchTerm, setSearchTerm] = useState("");
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });

  // Selected organization dossier
  const [selectedId, setSelectedId] = useState(routeOrgId || null);
  const [dossier, setDossier] = useState(null);
  const [loadingDossier, setLoadingDossier] = useState(false);
  const [activeTab, setActiveTab] = useState("details"); // details | team | events
  const [mobileView, setMobileView] = useState(routeOrgId ? "dossier" : "queue"); // queue | dossier

  // Modals & Action state
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [showSuspendModal, setShowSuspendModal] = useState(false);
  const [suspendReason, setSuspendReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  // Fetch list of organizations
  const fetchList = useCallback(async () => {
    try {
      setLoadingList(true);
      const params = { page: pagination.page, pageSize: 20 };
      if (filterTab === "PENDING" || filterTab === "VERIFIED" || filterTab === "REJECTED") {
        params.verificationStatus = filterTab;
      } else if (filterTab === "SUSPENDED") {
        params.status = "SUSPENDED";
      }

      const res = await getAdminOrganizations(params);
      const orgs = res.organizations || [];
      setOrganizations(orgs);
      if (res.pagination) {
        setPagination(res.pagination);
      }

      // If route or selectedId exists, keep it, else select first
      if (routeOrgId) {
        setSelectedId(routeOrgId);
      } else if (!selectedId && orgs.length > 0) {
        setSelectedId(orgs[0]._id);
      }
    } catch (err) {
      console.error("Failed to load organizations list:", err);
    } finally {
      setLoadingList(false);
    }
  }, [filterTab, pagination.page, routeOrgId, selectedId]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  // Fetch individual dossier
  const fetchDossier = useCallback(async (id) => {
    if (!id) return;
    try {
      setLoadingDossier(true);
      setActionError("");
      setActionSuccess("");
      const res = await getAdminOrganizationById(id);
      setDossier(res.organization);
    } catch (err) {
      console.error("Failed to fetch organization dossier:", err);
      setActionError("Failed to load organization details.");
    } finally {
      setLoadingDossier(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      fetchDossier(selectedId);
    }
  }, [selectedId, fetchDossier]);

  useEffect(() => {
    if (routeOrgId) {
      setSelectedId(routeOrgId);
      setMobileView("dossier");
    }
  }, [routeOrgId]);

  const handleSelectOrg = (id) => {
    setSelectedId(id);
    setMobileView("dossier");
    navigate(`/internal/organizations/${id}`);
  };

  // Actions
  const handleVerify = async () => {
    if (!selectedId) return;
    try {
      setActionLoading(true);
      setActionError("");
      await adminVerifyOrganization(selectedId);
      setActionSuccess("Organization verified successfully.");
      await fetchDossier(selectedId);
      fetchList();
    } catch (err) {
      setActionError(err.response?.data?.error || "Failed to verify organization.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selectedId || !rejectReason.trim()) return;
    try {
      setActionLoading(true);
      setActionError("");
      await adminRejectOrganizationVerification(selectedId, rejectReason.trim());
      setShowRejectModal(false);
      setRejectReason("");
      setActionSuccess("Verification request rejected.");
      await fetchDossier(selectedId);
      fetchList();
    } catch (err) {
      setActionError(err.response?.data?.error || "Failed to reject verification.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleSuspend = async () => {
    if (!selectedId || !suspendReason.trim()) return;
    try {
      setActionLoading(true);
      setActionError("");
      await adminSuspendOrganization(selectedId, suspendReason.trim());
      setShowSuspendModal(false);
      setSuspendReason("");
      setActionSuccess("Organization suspended.");
      await fetchDossier(selectedId);
      fetchList();
    } catch (err) {
      setActionError(err.response?.data?.error || "Failed to suspend organization.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRestore = async () => {
    if (!selectedId) return;
    try {
      setActionLoading(true);
      setActionError("");
      await adminRestoreOrganization(selectedId);
      setActionSuccess("Organization restored to Active status.");
      await fetchDossier(selectedId);
      fetchList();
    } catch (err) {
      setActionError(err.response?.data?.error || "Failed to restore organization.");
    } finally {
      setActionLoading(false);
    }
  };

  // Filtered orgs for search
  const filteredOrgs = organizations.filter((org) => {
    const term = searchTerm.toLowerCase();
    return (
      (org.name || "").toLowerCase().includes(term) ||
      (org.slug || "").toLowerCase().includes(term) ||
      (org.createdBy?.name || "").toLowerCase().includes(term) ||
      (org.createdBy?.email || "").toLowerCase().includes(term)
    );
  });

  return (
    <div className="desk-queue flex flex-col md:flex-row overflow-hidden h-[calc(100dvh-69px)]">
      {/* LEFT PANE: Organization Queue & List */}
      <section
        className={`w-full h-full md:w-80 lg:w-96 border-r border-[var(--admin-border)] bg-[var(--admin-surface)] flex-col shrink-0 ${
          mobileView === "dossier" ? "hidden md:flex" : "flex"
        }`}
        aria-label="Organizations queue"
      >
        {/* Header & Tabs */}
        <div className="p-4 border-b border-[var(--admin-border)] space-y-3">
          <div className="flex items-center justify-between">
            <h1>Organizations</h1>
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap gap-1">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilterTab(tab.key)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium transition cursor-pointer ${
                  filterTab === tab.key
                    ? "bg-[var(--admin-accent)] text-white font-bold"
                    : "text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-control)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search bar */}
          <div className="relative">
            <input
              type="text"
              placeholder="Search org, slug, or creator..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded bg-[var(--admin-control)] border border-[var(--admin-border)] text-[var(--admin-text)] placeholder-[var(--admin-muted)] focus:outline-none focus:border-[var(--admin-accent)]"
            />
            <FaSearch className="absolute left-2.5 top-2.5 text-[var(--admin-muted)] text-xs" />
          </div>
        </div>

        {/* List items */}
        <div className="flex-1 overflow-y-auto divide-y divide-[var(--admin-border)]">
          {loadingList ? (
            <div className="p-8 text-center text-xs text-[var(--admin-muted)]">
              Loading organizations...
            </div>
          ) : filteredOrgs.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--admin-muted)] space-y-1">
              <p className="font-semibold text-slate-600">No organizations found</p>
              <p className="text-[11px] text-[var(--admin-muted)]">Try another filter.</p>
            </div>
          ) : (
            filteredOrgs.map((org) => {
              const isSelected = org._id === selectedId;
              const isPending = org.verificationStatus === "PENDING";
              const isVerified = org.verificationStatus === "VERIFIED";
              const isSuspended = org.status === "SUSPENDED";

              return (
                <button
                  key={org._id}
                  type="button"
                  onClick={() => handleSelectOrg(org._id)}
                  className={`w-full text-left p-3.5 transition flex flex-col gap-1 cursor-pointer ${
                    isSelected
                      ? "bg-[var(--admin-control)] border-l-4 border-l-[var(--admin-accent)]"
                      : "hover:bg-[var(--admin-control)]/60 border-l-4 border-l-transparent"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--admin-text)] truncate">
                      {org.name}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {isSuspended ? (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-50/80 border border-red-200 text-red-800">
                          SUSPENDED
                        </span>
                      ) : isVerified ? (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50/80 border border-emerald-200 text-emerald-800">
                          VERIFIED
                        </span>
                      ) : isPending ? (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50/80 border border-amber-200 text-amber-800 animate-pulse">
                          PENDING
                        </span>
                      ) : (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          {org.verificationStatus}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-[11px] text-[var(--admin-accent)] truncate">
                    /{org.slug}
                  </p>

                  <div className="flex items-center justify-between text-[10px] text-[var(--admin-muted)] pt-1">
                    <span>by {org.createdBy?.name || "User"}</span>
                    <span>{new Date(org.createdAt).toLocaleDateString()}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* RIGHT PANE: Organization Review Dossier */}
      <section
        className={`flex-1 flex-col bg-[var(--admin-background)] overflow-y-auto ${
          mobileView === "queue" ? "hidden md:flex" : "flex"
        }`}
        aria-label="Organization review details"
      >
        {loadingDossier ? (
          <div className="flex-1 flex items-center justify-center p-12 text-xs text-[var(--admin-muted)]">
            Loading organization dossier...
          </div>
        ) : !dossier ? (
          <div className="flex-1 flex items-center justify-center p-12 text-xs text-[var(--admin-muted)]">
            Select a publisher to review.
          </div>
        ) : (
          <div className="p-4 sm:p-6 max-w-4xl mx-auto w-full space-y-6">
            {/* Mobile Back Button */}
            <button
              type="button"
              onClick={() => setMobileView("queue")}
              className="md:hidden inline-flex items-center space-x-1.5 text-xs text-[var(--admin-accent)] hover:text-[var(--admin-text)] font-medium min-h-[44px]"
            >
              <span>&larr; Back to Organizations Desk</span>
            </button>

            {/* Header info */}
            <div className="p-5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-lg bg-[var(--admin-control)] border border-[var(--admin-border)] flex items-center justify-center text-[var(--admin-accent)] text-lg font-bold">
                    <FaBuilding />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-[var(--admin-text)] tracking-tight">
                      {dossier.name}
                    </h2>
                    <p className="text-xs text-[var(--admin-accent)]">
                      https://8history.com/organizations/{dossier.slug}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded border ${
                      dossier.status === "ACTIVE"
                        ? "bg-emerald-50/60 border-emerald-200 text-emerald-800"
                        : "bg-red-50/60 border-red-200 text-red-800"
                    }`}
                  >
                    Status: {dossier.status}
                  </span>
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded border ${
                      dossier.verificationStatus === "VERIFIED"
                        ? "bg-emerald-50/60 border-emerald-200 text-emerald-800"
                        : dossier.verificationStatus === "PENDING"
                        ? "bg-amber-50/60 border-amber-200 text-amber-800"
                        : "bg-slate-100 border-slate-200 text-slate-600"
                    }`}
                  >
                    Verification: {dossier.verificationStatus}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                {dossier.verificationStatus !== "VERIFIED" && (
                  <button
                    type="button"
                    onClick={handleVerify}
                    disabled={actionLoading}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition disabled:opacity-50 cursor-pointer"
                  >
                    <FaCheckCircle />
                    <span>Approve Verification</span>
                  </button>
                )}

                {dossier.verificationStatus === "PENDING" && (
                  <button
                    type="button"
                    onClick={() => setShowRejectModal(true)}
                    disabled={actionLoading}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold transition disabled:opacity-50 cursor-pointer"
                  >
                    <FaTimesCircle />
                    <span>Reject Request</span>
                  </button>
                )}

                {dossier.status === "ACTIVE" ? (
                  <button
                    type="button"
                    onClick={() => setShowSuspendModal(true)}
                    disabled={actionLoading}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50/60 hover:bg-red-50 border border-red-200 text-red-800 text-xs font-medium transition disabled:opacity-50 cursor-pointer"
                  >
                    <FaBan />
                    <span>Suspend Org</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleRestore}
                    disabled={actionLoading}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition disabled:opacity-50 cursor-pointer"
                  >
                    <FaUndo />
                    <span>Restore Org</span>
                  </button>
                )}
              </div>
            </div>

            {/* Flash messages */}
            {actionError && (
              <div className="p-3.5 rounded-xl bg-red-50/60 border border-red-200 text-xs text-red-800 flex items-center gap-2">
                <FaExclamationTriangle className="text-red-800 shrink-0" />
                <span>{actionError}</span>
              </div>
            )}
            {actionSuccess && (
              <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                <FaCheckCircle className="text-emerald-800 shrink-0" />
                <span>{actionSuccess}</span>
              </div>
            )}

            {/* Verification Semantics Explainer per Part 2 */}
            <div className="p-4 rounded-xl bg-[var(--admin-control)] border border-[var(--admin-border)] text-xs space-y-1.5">
              <div className="flex items-center gap-2 text-[var(--admin-accent)] font-bold">
                <FaShieldAlt />
                <span>Verification Policy Standards (Phase 6 Part 2)</span>
              </div>
              <p className="text-[var(--admin-muted)] leading-relaxed">
                Organization verification confirms only that 8bloggen has confirmed this profile represents the claimed institution.
                It does <strong>NOT</strong> imply that every article published by this organization is factually verified automatically.
                All articles still undergo mandatory source validation and editorial moderation.
              </p>
            </div>

            {/* Dossier Tabs */}
            <div className="flex items-center gap-1 border-b border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setActiveTab("details")}
                className={`px-4 py-2 text-xs font-semibold border-b-2 transition cursor-pointer ${
                  activeTab === "details"
                    ? "border-[var(--admin-accent)] text-[var(--admin-accent)]"
                    : "border-transparent text-[var(--admin-muted)] hover:text-[var(--admin-text)]"
                }`}
              >
                Institutional Details
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("team")}
                className={`px-4 py-2 text-xs font-semibold border-b-2 transition cursor-pointer ${
                  activeTab === "team"
                    ? "border-[var(--admin-accent)] text-[var(--admin-accent)]"
                    : "border-transparent text-[var(--admin-muted)] hover:text-[var(--admin-text)]"
                }`}
              >
                Team Members ({dossier.members?.length || 0})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("events")}
                className={`px-4 py-2 text-xs font-semibold border-b-2 transition cursor-pointer ${
                  activeTab === "events"
                    ? "border-[var(--admin-accent)] text-[var(--admin-accent)]"
                    : "border-transparent text-[var(--admin-muted)] hover:text-[var(--admin-text)]"
                }`}
              >
                Audit History ({dossier.events?.length || 0})
              </button>
            </div>

            {/* TAB 1: DETAILS */}
            {activeTab === "details" && (
              <div className="space-y-4">
                <div className="p-5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--admin-muted)]">
                    Profile Information
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <span className="text-[var(--admin-muted)] block font-mono">Organization Name</span>
                      <span className="text-[var(--admin-text)] font-semibold">{dossier.name}</span>
                    </div>

                    <div>
                      <span className="text-[var(--admin-muted)] block font-mono">Location</span>
                      <span className="text-[var(--admin-text)]">{dossier.location || "Not specified"}</span>
                    </div>

                    <div>
                      <span className="text-[var(--admin-muted)] block font-mono">Official Website</span>
                      {dossier.website ? (
                        <a
                          href={dossier.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[var(--admin-accent)] hover:underline inline-flex items-center gap-1.5"
                        >
                          <span>{dossier.website}</span>
                          <FaExternalLinkAlt className="text-[10px]" />
                        </a>
                      ) : (
                        <span className="text-[var(--admin-muted)]">None provided</span>
                      )}
                    </div>

                    <div>
                      <span className="text-[var(--admin-muted)] block font-mono">Created By Contributor</span>
                      <span className="text-[var(--admin-text)]">
                        {dossier.createdBy?.name || "Unknown"} ({dossier.createdBy?.email || "No email"})
                      </span>
                    </div>

                    <div>
                      <span className="text-[var(--admin-muted)] block font-mono">Registration Date</span>
                      <span className="text-[var(--admin-text)]">
                        {new Date(dossier.createdAt).toLocaleString()}
                      </span>
                    </div>

                    <div>
                      <span className="text-[var(--admin-muted)] block font-mono">Verification Timestamp</span>
                      <span className="text-[var(--admin-text)]">
                        {dossier.verifiedAt ? new Date(dossier.verifiedAt).toLocaleString() : "Unverified"}
                      </span>
                    </div>
                  </div>

                  <div>
                    <span className="text-[var(--admin-muted)] block text-xs mb-1">
                      Institutional Scope & Description
                    </span>
                    <div className="p-3.5 rounded-lg bg-[var(--admin-control)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] leading-relaxed whitespace-pre-wrap">
                      {dossier.description || "No description provided."}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: TEAM */}
            {activeTab === "team" && (
              <div className="space-y-3">
                <div className="p-5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--admin-muted)] mb-3">
                    Active Organization Roster
                  </h3>

                  {!dossier.members || dossier.members.length === 0 ? (
                    <p className="text-xs text-[var(--admin-muted)]">No members recorded.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[var(--admin-border)] text-[var(--admin-muted)] text-[10px]">
                            <th className="py-2 px-3">Name</th>
                            <th className="py-2 px-3">Email</th>
                            <th className="py-2 px-3">Role</th>
                            <th className="py-2 px-3">Status</th>
                            <th className="py-2 px-3">Joined</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--admin-border)]">
                          {dossier.members.map((m) => (
                            <tr key={m._id} className="hover:bg-[var(--admin-control)]/50">
                              <td className="py-2.5 px-3 font-semibold text-[var(--admin-text)]">
                                {m.userId?.name || "User"}
                              </td>
                              <td className="py-2.5 px-3 text-[var(--admin-muted)] font-mono">
                                {m.userId?.email || "—"}
                              </td>
                              <td className="py-2.5 px-3">
                                <span className="text-[11px] px-2 py-0.5 rounded bg-[var(--admin-control)] text-[var(--admin-accent)] border border-[var(--admin-border)]">
                                  {m.role}
                                </span>
                              </td>
                              <td className="py-2.5 px-3">
                                <span
                                  className={`text-[10px] px-1.5 py-0.5 rounded ${
                                    m.status === "ACTIVE"
                                      ? "text-emerald-800"
                                      : "text-amber-800"
                                  }`}
                                >
                                  {m.status}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-[var(--admin-muted)]">
                                {new Date(m.createdAt).toLocaleDateString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: AUDIT EVENTS */}
            {activeTab === "events" && (
              <div className="space-y-3">
                <div className="p-5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--admin-muted)] mb-3 flex items-center gap-2">
                    <FaHistory className="text-[var(--admin-accent)]" />
                    <span>Immutable Audit Log</span>
                  </h3>

                  {!dossier.events || dossier.events.length === 0 ? (
                    <p className="text-xs text-[var(--admin-muted)]">No audit records recorded.</p>
                  ) : (
                    <div className="space-y-2">
                      {dossier.events.map((evt) => (
                        <div
                          key={evt._id}
                          className="p-3 rounded-lg bg-[var(--admin-control)] border border-[var(--admin-border)] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div>
                            <span className="text-[var(--admin-accent)] font-bold">
                              {evt.action}
                            </span>
                            {evt.reason && (
                              <p className="text-[11px] text-[var(--admin-muted)] mt-0.5">
                                Reason: {evt.reason}
                              </p>
                            )}
                          </div>
                          <span className="text-[10px] text-[var(--admin-muted)]">
                            {new Date(evt.createdAt).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* REJECT VERIFICATION MODAL */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="reject-org-modal-title">
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl max-w-md w-full p-5 sm:p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto my-auto">
            <h3 id="reject-org-modal-title" className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2">
              <FaTimesCircle className="text-amber-800" />
              <span>Reject Verification Request</span>
            </h3>
            <p className="text-xs text-[var(--admin-muted)] leading-relaxed">
              Provide an administrative explanation for rejecting this organization's verification request. The organization will remain active in unverified status.
            </p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Website domain does not match institutional registrant; unconfirmed credentials..."
              className="w-full p-3 text-xs bg-[var(--admin-control)] border border-[var(--admin-border)] rounded-lg text-[var(--admin-text)] focus:outline-none focus:border-[var(--admin-accent)]"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectReason("");
                }}
                className="px-3.5 py-1.5 rounded-lg text-xs text-[var(--admin-muted)] hover:text-[var(--admin-text)] bg-[var(--admin-control)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleReject}
                disabled={!rejectReason.trim() || actionLoading}
                className="px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-amber-700 hover:bg-amber-800 disabled:opacity-50 cursor-pointer"
              >
                {actionLoading ? "Rejecting..." : "Confirm Rejection"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUSPEND ORGANIZATION MODAL */}
      {showSuspendModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="suspend-org-modal-title">
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl max-w-md w-full p-5 sm:p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto my-auto">
            <h3 id="suspend-org-modal-title" className="text-base font-bold text-red-800 flex items-center gap-2">
              <FaBan className="text-red-800" />
              <span>Suspend Organization</span>
            </h3>
            <p className="text-xs text-[var(--admin-muted)] leading-relaxed">
              Suspending an organization immediately blocks its members from drafting, submitting, or publishing new reference articles under its byline.
            </p>
            <textarea
              rows={3}
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
              placeholder="e.g. Violation of neutral reference guidelines; disputed institutional ownership..."
              className="w-full p-3 text-xs bg-[var(--admin-control)] border border-[var(--admin-border)] rounded-lg text-[var(--admin-text)] focus:outline-none focus:border-[var(--admin-accent)]"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowSuspendModal(false);
                  setSuspendReason("");
                }}
                className="px-3.5 py-1.5 rounded-lg text-xs text-[var(--admin-muted)] hover:text-[var(--admin-text)] bg-[var(--admin-control)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSuspend}
                disabled={!suspendReason.trim() || actionLoading}
                className="px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-red-700 hover:bg-red-800 disabled:opacity-50 cursor-pointer"
              >
                {actionLoading ? "Suspending..." : "Confirm Suspension"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

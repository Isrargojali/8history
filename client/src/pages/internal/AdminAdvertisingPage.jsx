// client/src/pages/internal/AdminAdvertisingPage.jsx

import React, { useState, useEffect, useMemo } from "react";
import {
  getAdvertisingSummary,
  getCampaignAnalytics,
  listAdvertisers,
  createAdvertiser,
  updateAdvertiser,
  listCampaigns,
  createCampaign,
  updateCampaign,
  activateCampaign,
  pauseCampaign,
  listCreatives,
  createCreative,
} from "../../features/advertising/api/adsApi";
import AdvertiserModal from "./advertising/AdvertiserModal";
import CampaignModal from "./advertising/CampaignModal";
import CreativesModal from "./advertising/CreativesModal";
import {
  FaBullhorn,
  FaPlus,
  FaChartLine,
  FaEye,
  FaMousePointer,
  FaPercentage,
  FaExternalLinkAlt,
  FaImage,
  FaEdit,
  FaTimes,
  FaSearch,
  FaFilter,
  FaShieldAlt,
  FaPlay,
  FaPause,
  FaBan,
  FaLayerGroup,
  FaCalendarAlt,
  FaTag
} from "react-icons/fa";

const ALL_PLACEMENTS = [
  { key: "ARTICLE_BEFORE_SOURCES", label: "Article (Before Sources)" },
  { key: "ARTICLE_AFTER_INTRO", label: "Article (After Intro)" },
  { key: "HOME_AFTER_LATEST", label: "Home (After Latest References)" },
  { key: "HOME_AFTER_FEATURED", label: "Homepage sidebar · Sponsored post" },
  { key: "CATEGORY_FEED_INLINE", label: "Category Archive (Inline)" },
  { key: "SEARCH_FEED_INLINE", label: "Search Results (Inline)" }
];

export default function AdminAdvertisingPage() {
  const [activeTab, setActiveTab] = useState("overview"); // "overview" | "campaigns" | "advertisers"
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Summary Metrics
  const [summary, setSummary] = useState(null);

  // Data lists
  const [advertisers, setAdvertisers] = useState([]);
  const [campaigns, setCampaigns] = useState([]);

  // Campaign search and filters
  const [campaignSearch, setCampaignSearch] = useState("");
  const [campaignStatusFilter, setCampaignStatusFilter] = useState("ALL");
  const [campaignPlacementFilter, setCampaignPlacementFilter] = useState("ALL");

  // Advertiser search and filters
  const [advertiserSearch, setAdvertiserSearch] = useState("");
  const [advertiserStatusFilter, setAdvertiserStatusFilter] = useState("ALL");

  // Modals
  const [showAdvertiserModal, setShowAdvertiserModal] = useState(false);
  const [editingAdvertiser, setEditingAdvertiser] = useState(null);
  const [advertiserForm, setAdvertiserForm] = useState({
    name: "",
    website: "",
    contactName: "",
    contactEmail: "",
    status: "ACTIVE"
  });

  const [showCampaignModal, setShowCampaignModal] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [campaignForm, setCampaignForm] = useState({
    advertiserId: "",
    name: "",
    startAt: "",
    endAt: "",
    placements: ["ARTICLE_BEFORE_SOURCES"],
    targetCategories: "",
    priority: 5,
    disclosureLabel: "Advertisement",
    pricingModel: "FLAT",
    rate: 0,
    currency: "PKR",
    notes: ""
  });

  const [activeCampaignCreatives, setActiveCampaignCreatives] = useState(null);
  const [creativesList, setCreativesList] = useState([]);
  const [showCreativeModal, setShowCreativeModal] = useState(false);
  const [creativeForm, setCreativeForm] = useState({
    type: "IMAGE",
    headline: "",
    body: "",
    destinationUrl: "",
    altText: "",
    mediaUrl: ""
  });

  // Selected Campaign Analytics Drilldown
  const [selectedAnalytics, setSelectedAnalytics] = useState(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [sumRes, advRes, campRes] = await Promise.all([
        getAdvertisingSummary(),
        listAdvertisers({ limit: 100 }),
        listCampaigns({ limit: 100 })
      ]);

      setSummary(sumRes.overview);
      setAdvertisers(advRes.advertisers || []);
      setCampaigns(campRes.campaigns || []);
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || "Failed to load advertising data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const showNotification = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  // =========================================================================
  // FILTERED LISTS
  // =========================================================================

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((camp) => {
      const q = campaignSearch.toLowerCase().trim();
      const nameMatch = !q || (camp.name && camp.name.toLowerCase().includes(q));
      const advertiserMatch = !q || (camp.advertiserId?.name && camp.advertiserId.name.toLowerCase().includes(q));
      const textMatches = nameMatch || advertiserMatch;

      const statusMatches =
        campaignStatusFilter === "ALL" || camp.status === campaignStatusFilter;

      const placementMatches =
        campaignPlacementFilter === "ALL" ||
        (camp.placements && camp.placements.includes(campaignPlacementFilter));

      return textMatches && statusMatches && placementMatches;
    });
  }, [campaigns, campaignSearch, campaignStatusFilter, campaignPlacementFilter]);

  const filteredAdvertisers = useMemo(() => {
    return advertisers.filter((adv) => {
      const q = advertiserSearch.toLowerCase().trim();
      const textMatches =
        !q ||
        (adv.name && adv.name.toLowerCase().includes(q)) ||
        (adv.contactName && adv.contactName.toLowerCase().includes(q)) ||
        (adv.contactEmail && adv.contactEmail.toLowerCase().includes(q));

      const statusMatches =
        advertiserStatusFilter === "ALL" || adv.status === advertiserStatusFilter;

      return textMatches && statusMatches;
    });
  }, [advertisers, advertiserSearch, advertiserStatusFilter]);

  // =========================================================================
  // ADVERTISER HANDLERS
  // =========================================================================

  const handleOpenAdvertiserModal = (adv = null) => {
    if (adv) {
      setEditingAdvertiser(adv);
      setAdvertiserForm({
        name: adv.name,
        website: adv.website || "",
        contactName: adv.contactName || "",
        contactEmail: adv.contactEmail || "",
        status: adv.status
      });
    } else {
      setEditingAdvertiser(null);
      setAdvertiserForm({
        name: "",
        website: "",
        contactName: "",
        contactEmail: "",
        status: "ACTIVE"
      });
    }
    setShowAdvertiserModal(true);
  };

  const handleSaveAdvertiser = async (e) => {
    e.preventDefault();
    try {
      setError(null);
      if (editingAdvertiser) {
        await updateAdvertiser(editingAdvertiser._id, advertiserForm);
        showNotification("Advertiser updated successfully.");
      } else {
        await createAdvertiser(advertiserForm);
        showNotification("Advertiser created successfully.");
      }
      setShowAdvertiserModal(false);
      loadData();
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || "Failed to save advertiser.");
    }
  };

  // =========================================================================
  // CAMPAIGN HANDLERS
  // =========================================================================

  const handleOpenCampaignModal = (camp = null) => {
    if (camp) {
      setEditingCampaign(camp);
      setCampaignForm({
        advertiserId: camp.advertiserId?._id || camp.advertiserId,
        name: camp.name,
        startAt: camp.startAt ? new Date(camp.startAt).toISOString().split("T")[0] : "",
        endAt: camp.endAt ? new Date(camp.endAt).toISOString().split("T")[0] : "",
        placements: camp.placements || ["ARTICLE_BEFORE_SOURCES"],
        targetCategories: (camp.targeting?.categories || []).join(", "),
        priority: camp.priority || 5,
        disclosureLabel: camp.disclosureLabel || "Advertisement",
        pricingModel: camp.pricingModel || "FLAT",
        rate: camp.rate || 0,
        currency: camp.currency || "PKR",
        notes: camp.notes || ""
      });
    } else {
      setEditingCampaign(null);
      const today = new Date().toISOString().split("T")[0];
      const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
      setCampaignForm({
        advertiserId: advertisers[0]?._id || "",
        name: "",
        startAt: today,
        endAt: nextMonth,
        placements: ["ARTICLE_BEFORE_SOURCES"],
        targetCategories: "",
        priority: 5,
        disclosureLabel: "Advertisement",
        pricingModel: "FLAT",
        rate: 0,
        currency: "PKR",
        notes: ""
      });
    }
    setShowCampaignModal(true);
  };

  const handleSaveCampaign = async (e) => {
    e.preventDefault();
    try {
      setError(null);
      const payload = {
        ...campaignForm,
        targeting: {
          categories: campaignForm.targetCategories
            ? campaignForm.targetCategories.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean)
            : [],
          placements: campaignForm.placements
        }
      };

      if (editingCampaign) {
        await updateCampaign(editingCampaign._id, payload);
        showNotification("Campaign updated successfully.");
      } else {
        const { campaign } = await createCampaign(payload);
        if (campaign.placements.includes("HOME_AFTER_FEATURED")) {
          setActiveTab("campaigns");
          handleOpenCreatives(campaign);
        }
        showNotification("Campaign created successfully.");
      }
      setShowCampaignModal(false);
      loadData();
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || "Failed to save campaign.");
    }
  };

  const handleActivateCampaign = async (id) => {
    try {
      setError(null);
      await activateCampaign(id);
      showNotification("Campaign activated successfully.");
      loadData();
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || "Failed to activate campaign.");
    }
  };

  const handlePauseCampaign = async (id) => {
    try {
      setError(null);
      await pauseCampaign(id);
      showNotification("Campaign paused.");
      loadData();
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || "Failed to pause campaign.");
    }
  };


  // =========================================================================
  // CREATIVES HANDLERS
  // =========================================================================

  const handleOpenCreatives = async (campaign) => {
    try {
      setActiveCampaignCreatives(campaign);
      const res = await listCreatives(campaign._id);
      setCreativesList(res.creatives || []);
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || "Failed to load creatives.");
    }
  };

  const handleSaveCreative = async (e) => {
    e.preventDefault();
    try {
      setError(null);
      await createCreative(activeCampaignCreatives._id, {
        ...creativeForm,
        advertiserId: activeCampaignCreatives.advertiserId?._id || activeCampaignCreatives.advertiserId
      });
      showNotification("Creative added to campaign.");
      setShowCreativeModal(false);
      if (activeCampaignCreatives.placements?.includes("HOME_AFTER_FEATURED")) {
        setActiveCampaignCreatives(null);
        setActiveTab("campaigns");
      } else {
        handleOpenCreatives(activeCampaignCreatives);
      }
      loadData();
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || "Failed to save creative.");
    }
  };

  const handleViewAnalytics = async (campaign) => {
    try {
      const res = await getCampaignAnalytics(campaign._id);
      setSelectedAnalytics(res.analytics);
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || "Failed to fetch analytics.");
    }
  };

  return (
    <div className="flex-1 px-4 py-7 sm:p-8 space-y-8 max-w-7xl mx-auto w-full">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[var(--admin-border)] pb-6">
          <h1>Advertising</h1>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => {
                handleOpenCampaignModal();
                setCampaignForm(form => ({ ...form, placements: ["HOME_AFTER_FEATURED"], disclosureLabel: "Sponsored" }));
              }}
              className="px-4 py-2 rounded-lg bg-[var(--admin-accent)] text-white font-semibold text-xs cursor-pointer"
            >
              Sponsor a post
            </button>
            <button
              onClick={() => handleOpenCampaignModal()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-[var(--admin-border)] text-[var(--admin-accent)] font-semibold text-xs transition shadow-sm cursor-pointer"
            >
              <FaPlus className="text-[10px]" />
              <span>New campaign</span>
            </button>
            <button
              onClick={() => handleOpenAdvertiserModal()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--admin-control)] hover:bg-[var(--admin-surface-raised)] text-[var(--admin-text)] border border-[var(--admin-border)] font-medium text-xs transition cursor-pointer"
            >
              <FaPlus className="text-[10px]" />
              <span>New advertiser</span>
            </button>
          </div>
        </div>

        {/* System Alert Banners */}
        {error && (
          <div className="p-4 rounded-xl bg-[var(--admin-danger-surface)] border border-[var(--admin-danger)]/40 text-[var(--admin-danger)] text-xs flex items-center justify-between shadow-xs">
            <span className="font-medium">{error}</span>
            <button onClick={() => setError(null)} className="text-[var(--admin-danger)] hover:text-[var(--admin-text)] p-1">
              <FaTimes />
            </button>
          </div>
        )}
        {successMsg && (
          <div className="p-4 rounded-xl bg-[var(--admin-success-surface)] border border-[var(--admin-success)]/40 text-[var(--admin-success)] text-xs flex items-center justify-between shadow-xs">
            <span className="font-medium">{successMsg}</span>
            <button onClick={() => setSuccessMsg(null)} className="text-[var(--admin-success)] hover:text-[var(--admin-text)] p-1">
              <FaTimes />
            </button>
          </div>
        )}

        {/* Navigation Tabs Bar */}
        <div className="flex items-center justify-between sm:justify-start gap-2 sm:gap-8 whitespace-nowrap overflow-x-auto border-b border-[var(--admin-border)]">
          <button
            onClick={() => setActiveTab("overview")}
            className={`pb-3 text-xs font-medium border-b-2 transition flex items-center gap-2 cursor-pointer ${
              activeTab === "overview"
                ? "border-[var(--admin-accent)] text-[var(--admin-text)] font-semibold"
                : "border-transparent text-[var(--admin-muted)] hover:text-[var(--admin-text)]"
            }`}
          >
            <span>Overview</span>
          </button>
          <button
            onClick={() => setActiveTab("campaigns")}
            className={`pb-3 text-xs font-medium border-b-2 transition flex items-center gap-2 cursor-pointer ${
              activeTab === "campaigns"
                ? "border-[var(--admin-accent)] text-[var(--admin-text)] font-semibold"
                : "border-transparent text-[var(--admin-muted)] hover:text-[var(--admin-text)]"
            }`}
          >
            <span>Campaigns</span>
            <span className="hidden sm:inline px-2 py-0.5 rounded-full text-[10px] bg-[var(--admin-control)] text-[var(--admin-muted)]">
              {campaigns.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("advertisers")}
            className={`pb-3 text-xs font-medium border-b-2 transition flex items-center gap-2 cursor-pointer ${
              activeTab === "advertisers"
                ? "border-[var(--admin-accent)] text-[var(--admin-text)] font-semibold"
                : "border-transparent text-[var(--admin-muted)] hover:text-[var(--admin-text)]"
            }`}
          >
            <span>Advertisers</span>
            <span className="hidden sm:inline px-2 py-0.5 rounded-full text-[10px] bg-[var(--admin-control)] text-[var(--admin-muted)]">
              {advertisers.length}
            </span>
          </button>
        </div>

        {/* Loading State Spinner */}
        {loading && (
          <div className="p-12 text-center text-[var(--admin-muted)] text-xs bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl">
            Loading ads…
          </div>
        )}

        {/* TAB 1: OVERVIEW & METRICS */}
        {!loading && activeTab === "overview" && (
          <div className="space-y-8">
            {/* KPI Cards Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-3 sm:p-5 rounded-[16px] bg-[var(--admin-surface)] border border-[var(--admin-border)] hover:border-[var(--admin-border)] transition flex flex-col justify-between shadow-xs">
                <div className="flex items-center justify-between text-[var(--admin-muted)] text-xs">
                  <span className="text-[11px] uppercase tracking-wider text-[var(--admin-muted)] font-medium">
                    Active
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-[var(--admin-surface-raised)] border border-[var(--admin-border)] flex items-center justify-center text-[var(--admin-accent)]">
                    <FaBullhorn className="text-xs" />
                  </div>
                </div>
                <div className="mt-4">
                  <div className="text-3xl font-normal text-[var(--admin-text)] admin-heading-serif">
                    {summary?.activeCampaigns || 0}
                    <span className="text-xs font-normal text-[var(--admin-muted)] ml-2">
                      / {summary?.totalCampaigns || 0} total
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-3 sm:p-5 rounded-[16px] bg-[var(--admin-surface)] border border-[var(--admin-border)] hover:border-[var(--admin-border)] transition flex flex-col justify-between shadow-xs">
                <div className="flex items-center justify-between text-[var(--admin-muted)] text-xs">
                  <span className="text-[11px] uppercase tracking-wider text-[var(--admin-muted)] font-medium">
                    Impressions
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-[var(--admin-surface-raised)] border border-[var(--admin-border)] flex items-center justify-center text-[var(--admin-accent)]">
                    <FaEye className="text-xs" />
                  </div>
                </div>
                <div className="mt-4">
                  <div className="text-3xl font-normal text-[var(--admin-text)] admin-heading-serif">
                    {(summary?.totalImpressions || 0).toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="p-3 sm:p-5 rounded-[16px] bg-[var(--admin-surface)] border border-[var(--admin-border)] hover:border-[var(--admin-border)] transition flex flex-col justify-between shadow-xs">
                <div className="flex items-center justify-between text-[var(--admin-muted)] text-xs">
                  <span className="text-[11px] uppercase tracking-wider text-[var(--admin-muted)] font-medium">
                    Clicks
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-[var(--admin-surface-raised)] border border-[var(--admin-border)] flex items-center justify-center text-[var(--admin-accent)]">
                    <FaMousePointer className="text-xs" />
                  </div>
                </div>
                <div className="mt-4">
                  <div className="text-3xl font-normal text-[var(--admin-text)] admin-heading-serif">
                    {(summary?.totalClicks || 0).toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="p-3 sm:p-5 rounded-[16px] bg-[var(--admin-surface)] border border-[var(--admin-border)] hover:border-[var(--admin-border)] transition flex flex-col justify-between shadow-xs">
                <div className="flex items-center justify-between text-[var(--admin-muted)] text-xs">
                  <span className="text-[11px] uppercase tracking-wider text-[var(--admin-muted)] font-medium">
                    CTR
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-[var(--admin-surface-raised)] border border-[var(--admin-border)] flex items-center justify-center text-[var(--admin-accent)]">
                    <FaPercentage className="text-xs" />
                  </div>
                </div>
                <div className="mt-4">
                  <div className="text-3xl font-normal text-[var(--admin-text)] admin-heading-serif">
                    {summary?.ctr || 0}%
                  </div>
                </div>
              </div>
            </div>

            {/* Campaign Analytics Drilldown Section */}
            {selectedAnalytics && (
              <div className="p-6 rounded-[16px] bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-5 shadow-sm animate-fadeIn">
                <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-4">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[var(--admin-accent)] font-semibold">
                      PERFORMANCE BREAKDOWN
                    </span>
                    <h3 className="text-lg font-normal text-[var(--admin-text)] admin-heading-serif mt-0.5">
                      Flight Analytics: {selectedAnalytics.name}
                    </h3>
                  </div>
                  <button
                    onClick={() => setSelectedAnalytics(null)}
                    className="text-xs px-3 py-1.5 rounded-lg bg-[var(--admin-control)] border border-[var(--admin-border)] text-[var(--admin-muted)] hover:text-[var(--admin-text)] transition cursor-pointer"
                  >
                    Close Analytics
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-4 rounded-xl bg-[var(--admin-surface-raised)] border border-[var(--admin-border)]">
                    <span className="text-[10px] uppercase tracking-wider text-[var(--admin-muted)] block">
                      Impressions Delivered
                    </span>
                    <strong className="text-2xl text-[var(--admin-text)] admin-heading-serif font-normal block mt-1">
                      {selectedAnalytics.impressions?.toLocaleString() || 0}
                    </strong>
                  </div>
                  <div className="p-4 rounded-xl bg-[var(--admin-surface-raised)] border border-[var(--admin-border)]">
                    <span className="text-[10px] uppercase tracking-wider text-[var(--admin-muted)] block">
                      Outbound Clicks
                    </span>
                    <strong className="text-2xl text-[var(--admin-text)] admin-heading-serif font-normal block mt-1">
                      {selectedAnalytics.clicks?.toLocaleString() || 0}
                    </strong>
                  </div>
                  <div className="p-4 rounded-xl bg-[var(--admin-surface-raised)] border border-[var(--admin-border)]">
                    <span className="text-[10px] uppercase tracking-wider text-[var(--admin-muted)] block">
                      CTR
                    </span>
                    <strong className="text-2xl text-[var(--admin-accent)] admin-heading-serif font-normal block mt-1">
                      {selectedAnalytics.ctr}%
                    </strong>
                  </div>
                </div>

                {selectedAnalytics.placements?.length > 0 && (
                  <div className="pt-2">
                    <h4 className="text-xs uppercase tracking-wider text-[var(--admin-muted)] mb-3">
                      Placements Performance Allocation
                    </h4>
                    <div className="overflow-x-auto rounded-xl border border-[var(--admin-border)] bg-[var(--admin-input)]">
                      <table className="desk-records w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-[var(--admin-border)] bg-[var(--admin-surface-raised)] text-[var(--admin-muted)] text-[10px] uppercase">
                            <th className="py-2.5 px-4 font-semibold">Placement Slot</th>
                            <th className="py-2.5 px-4 font-semibold">Impressions</th>
                            <th className="py-2.5 px-4 font-semibold">Clicks</th>
                            <th className="py-2.5 px-4 font-semibold">CTR</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--admin-border)]">
                          {selectedAnalytics.placements.map((p) => (
                            <tr key={p.placement} className="text-[var(--admin-text)] hover:bg-[var(--admin-surface-raised)]/40 transition">
                              <td data-label="Placement Slot" className="py-2.5 px-4 text-xs">{p.placement}</td>
                              <td data-label="Impressions" className="py-2.5 px-4 text-xs">{p.impressions.toLocaleString()}</td>
                              <td data-label="Clicks" className="py-2.5 px-4 text-xs">{p.clicks.toLocaleString()}</td>
                              <td data-label="CTR" className="py-2.5 px-4 text-xs text-[var(--admin-accent)] font-semibold">{p.ctr}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Editorial Independence Notice */}
            <div className="p-6 rounded-2xl bg-[var(--admin-surface)] border-l-4 border-l-[var(--admin-accent)] border-y border-r border-[var(--admin-border)] space-y-2.5 text-xs shadow-xs">
              <div className="flex items-center gap-2 text-[var(--admin-accent)]">
                <FaShieldAlt className="text-sm" />
                <h4 className="font-bold uppercase tracking-wider text-[11px] text-[var(--admin-text)]">
                  Editorial independence
                </h4>
              </div>
              <p className="text-[var(--admin-muted)] leading-relaxed text-xs">
                Label every sponsorship. Advertising does not affect verification, trust or moderation.
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: CAMPAIGNS */}
        {!loading && activeTab === "campaigns" && (
          <div className="space-y-4">
            {/* Filter & Search Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl p-3">
              <div className="relative flex-1 sm:max-w-sm">
                <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-muted)] text-xs" />
                <input
                  type="text"
                  value={campaignSearch}
                  onChange={(e) => setCampaignSearch(e.target.value)}
                  placeholder="Search campaign or advertiser..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[var(--admin-input)] border border-[var(--admin-border)] text-[var(--admin-text)] placeholder-[var(--admin-muted)]/50 text-xs focus:outline-hidden focus:border-[var(--admin-accent)] transition"
                />
              </div>

              <div className="grid gap-2 lg:flex lg:items-center">
                <div className="flex items-center gap-1.5">
                  <FaFilter className="hidden lg:block text-[10px] text-[var(--admin-muted)]" />
                  <select
                    aria-label="Filter by status" value={campaignStatusFilter}
                    onChange={(e) => setCampaignStatusFilter(e.target.value)}
                    className="w-full lg:w-auto px-2.5 py-1.5 rounded-lg bg-[var(--admin-input)] border border-[var(--admin-border)] text-[var(--admin-text)] text-xs focus:outline-hidden focus:border-[var(--admin-accent)] transition"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="PAUSED">PAUSED</option>
                    <option value="SCHEDULED">SCHEDULED</option>
                    <option value="DRAFT">DRAFT</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                </div>

                <select
                  aria-label="Filter by placement" value={campaignPlacementFilter}
                  onChange={(e) => setCampaignPlacementFilter(e.target.value)}
                  className="w-full lg:w-auto px-2.5 py-1.5 rounded-lg bg-[var(--admin-input)] border border-[var(--admin-border)] text-[var(--admin-text)] text-xs focus:outline-hidden focus:border-[var(--admin-accent)] transition"
                >
                  <option value="ALL">All Placements</option>
                  {ALL_PLACEMENTS.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.label}
                    </option>
                  ))}
                </select>

                <span className="hidden lg:inline whitespace-nowrap text-xs text-[var(--admin-muted)] ml-1">
                  Showing {filteredCampaigns.length} of {campaigns.length}
                </span>
              </div>
            </div>

            {/* Campaigns Table */}
            <div className="overflow-x-auto rounded-[16px] border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-xs">
              <table className="desk-records w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] bg-[var(--admin-surface-raised)] text-[var(--admin-muted)] uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-4 font-semibold">Campaign</th>
                    <th className="py-3 px-4 font-semibold">Advertiser</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold">Placements</th>
                    <th className="py-3 px-4 font-semibold">Dates</th>
                    <th className="py-3 px-4 font-semibold text-center">Priority</th>
                    <th className="py-3 px-4 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {filteredCampaigns.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-[var(--admin-muted)] space-y-2">
                        <FaBullhorn className="text-2xl mx-auto opacity-30 text-[var(--admin-muted)] mb-2" />
                        <p className="font-medium text-[var(--admin-text)]">No campaigns found.</p>
                        <p className="text-[11px] text-[var(--admin-muted)]">
                          {campaignSearch || campaignStatusFilter !== "ALL" || campaignPlacementFilter !== "ALL"
                            ? "Try adjusting your search query or filter parameters."
                            : "Create your first direct advertising campaign using the button above."}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredCampaigns.map((camp) => (
                      <tr key={camp._id} className="hover:bg-[var(--admin-surface-raised)]/50 text-[var(--admin-text)] transition">
                        <td data-label="Campaign" className="py-3.5 px-4">
                          <strong className="block text-[var(--admin-text)] font-medium text-xs">{camp.name}</strong>
                          <span className="text-[10px] text-[var(--admin-muted)] mt-0.5 block">
                            {camp.creativeIds?.length || 0} {camp.creativeIds?.length === 1 ? "ad" : "ads"} &bull; {camp.disclosureLabel}
                          </span>
                        </td>
                        <td data-label="Advertiser" className="py-3.5 px-4 text-[var(--admin-muted)] font-medium">
                          {camp.advertiserId?.name || "Unknown Partner"}
                        </td>
                        <td data-label="Status" className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              camp.status === "ACTIVE"
                                ? "bg-[var(--admin-success-surface)] text-[var(--admin-success)] border border-[var(--admin-success)]/30"
                                : camp.status === "PAUSED"
                                ? "bg-[var(--admin-selected)] text-[var(--admin-accent)] border border-[var(--admin-accent)]/30"
                                : camp.status === "SCHEDULED"
                                ? "bg-[var(--admin-surface-raised)] text-[var(--admin-accent)] border border-[var(--admin-accent)]/30"
                                : "bg-[var(--admin-control)] text-[var(--admin-muted)] border border-[var(--admin-border)]"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                camp.status === "ACTIVE"
                                  ? "bg-[var(--admin-success)]"
                                  : camp.status === "PAUSED"
                                  ? "bg-[var(--admin-accent)]"
                                  : camp.status === "SCHEDULED"
                                  ? "bg-[var(--admin-accent)]"
                                  : "bg-[var(--admin-muted)]"
                              }`}
                            />
                            <span>{camp.status}</span>
                          </span>
                        </td>
                        <td data-label="Placements" className="py-3.5 px-4">
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {(camp.placements || []).length > 0 ? (
                              camp.placements.map((plc) => (
                                <span
                                  key={plc}
                                  className="px-1.5 py-0.5 rounded bg-[var(--admin-control)] text-[var(--admin-muted)] text-xs border border-[var(--admin-border)]"
                                >
                                  {ALL_PLACEMENTS.find(item => item.key === plc)?.label || plc}
                                </span>
                              ))
                            ) : (
                              <span className="text-[10px] text-[var(--admin-muted)] italic">None</span>
                            )}
                          </div>
                        </td>
                        <td data-label="Dates" className="py-3.5 px-4 text-[var(--admin-muted)] text-[11px] whitespace-nowrap">
                          {new Date(camp.startAt).toLocaleDateString()} &rarr;{" "}
                          {new Date(camp.endAt).toLocaleDateString()}
                        </td>
                        <td data-label="Priority" className="py-3.5 px-4 text-center">
                          <span className="inline-block px-2 py-0.5 rounded bg-[var(--admin-control)] text-[var(--admin-accent)] font-bold text-[11px] border border-[var(--admin-border)]">
                            {camp.priority}
                          </span>
                        </td>
                        <td data-label="Actions" className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            onClick={() => handleOpenCreatives(camp)}
                            className="px-2.5 py-1 rounded-md bg-[var(--admin-control)] text-xs text-[var(--admin-text)] hover:text-[var(--admin-accent)] hover:border-[var(--admin-accent)]/40 border border-[var(--admin-border)] transition cursor-pointer"
                            title="Manage Creative Assets"
                          >
                            Creatives
                          </button>
                          <button
                            onClick={() => handleViewAnalytics(camp)}
                            className="px-2.5 py-1 rounded-md bg-[var(--admin-control)] text-xs text-[var(--admin-text)] hover:text-[var(--admin-success)] hover:border-[var(--admin-success)]/40 border border-[var(--admin-border)] transition cursor-pointer"
                            title="View performance"
                          >
                            Analytics
                          </button>
                          {camp.status === "ACTIVE" ? (
                            <button
                              onClick={() => handlePauseCampaign(camp._id)}
                              className="px-2.5 py-1 rounded-md bg-[var(--admin-selected)] text-[var(--admin-accent)] text-xs hover:bg-[var(--admin-selected)] border border-[var(--admin-accent)]/30 transition cursor-pointer"
                              title="Pause Campaign"
                            >
                              Pause
                            </button>
                          ) : camp.status === "PAUSED" || camp.status === "DRAFT" || camp.status === "SCHEDULED" ? (
                            <button
                              onClick={() => handleActivateCampaign(camp._id)}
                              className="px-2.5 py-1 rounded-md bg-[var(--admin-success-surface)] text-[var(--admin-success)] text-xs hover:bg-[var(--admin-success-surface)] border border-[var(--admin-success)]/30 transition cursor-pointer"
                              title="Activate Campaign"
                            >
                              Activate
                            </button>
                          ) : null}
                          <button
                            onClick={() => handleOpenCampaignModal(camp)}
                            className="px-2.5 py-1 rounded-md bg-[var(--admin-control)] text-xs text-[var(--admin-text)] hover:text-[var(--admin-text)] border border-[var(--admin-border)] transition cursor-pointer"
                            title="Edit Campaign"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: ADVERTISERS */}
        {!loading && activeTab === "advertisers" && (
          <div className="space-y-4">
            {/* Filter & Search Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl p-3">
              <div className="relative flex-1 sm:max-w-sm">
                <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-muted)] text-xs" />
                <input
                  type="text"
                  value={advertiserSearch}
                  onChange={(e) => setAdvertiserSearch(e.target.value)}
                  placeholder="Search partner by name or contact..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[var(--admin-input)] border border-[var(--admin-border)] text-[var(--admin-text)] placeholder-[var(--admin-muted)]/50 text-xs focus:outline-hidden focus:border-[var(--admin-accent)] transition"
                />
              </div>

              <div className="grid gap-2 lg:flex lg:items-center">
                <div className="flex items-center gap-1.5">
                  <FaFilter className="hidden lg:block text-[10px] text-[var(--admin-muted)]" />
                  <select
                    aria-label="Filter by status" value={advertiserStatusFilter}
                    onChange={(e) => setAdvertiserStatusFilter(e.target.value)}
                    className="w-full lg:w-auto px-2.5 py-1.5 rounded-lg bg-[var(--admin-input)] border border-[var(--admin-border)] text-[var(--admin-text)] text-xs focus:outline-hidden focus:border-[var(--admin-accent)] transition"
                  >
                    <option value="ALL">All Account Statuses</option>
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                  </select>
                </div>

                <span className="hidden lg:inline whitespace-nowrap text-xs text-[var(--admin-muted)] ml-1">
                  Showing {filteredAdvertisers.length} of {advertisers.length}
                </span>
              </div>
            </div>

            {/* Advertisers Table */}
            <div className="overflow-x-auto rounded-[16px] border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-xs">
              <table className="desk-records w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] bg-[var(--admin-surface-raised)] text-[var(--admin-muted)] uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-4 font-semibold">Advertiser</th>
                    <th className="py-3 px-4 font-semibold">Slug</th>
                    <th className="py-3 px-4 font-semibold">Website</th>
                    <th className="py-3 px-4 font-semibold">Contact</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {filteredAdvertisers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-[var(--admin-muted)] space-y-2">
                        <FaBullhorn className="text-2xl mx-auto opacity-30 text-[var(--admin-muted)] mb-2" />
                        <p className="font-medium text-[var(--admin-text)]">No registered advertisers found.</p>
                        <p className="text-[11px] text-[var(--admin-muted)]">
                          {advertiserSearch || advertiserStatusFilter !== "ALL"
                            ? "Try adjusting your search query or filter parameters."
                            : "Register your first commercial sponsor using the New Advertiser button."}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredAdvertisers.map((adv) => (
                      <tr key={adv._id} className="hover:bg-[var(--admin-surface-raised)]/50 text-[var(--admin-text)] transition">
                        <td data-label="Advertiser" className="py-3.5 px-4 font-semibold text-[var(--admin-text)]">
                          <div className="flex items-center gap-2">
                            <span>{adv.name}</span>
                          </div>
                        </td>
                        <td data-label="Slug" className="py-3.5 px-4 text-[11px] text-[var(--admin-muted)]">
                          {adv.slug}
                        </td>
                        <td data-label="Website" className="py-3.5 px-4 text-[var(--admin-muted)]">
                          {adv.website ? (
                            <a
                              href={adv.website}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[var(--admin-accent)] hover:underline inline-flex items-center gap-1 text-[11px]"
                            >
                              <span>{adv.website.replace(/^https?:\/\//, "")}</span>
                              <FaExternalLinkAlt className="text-[9px]" />
                            </a>
                          ) : (
                            <span className="text-[var(--admin-muted)]/50">—</span>
                          )}
                        </td>
                        <td data-label="Contact" className="py-3.5 px-4 text-[var(--admin-muted)]">
                          {adv.contactName ? <div className="text-[var(--admin-text)] text-xs">{adv.contactName}</div> : null}
                          {adv.contactEmail ? (
                            <div className="text-[11px] text-[var(--admin-muted)] font-mono">{adv.contactEmail}</div>
                          ) : null}
                          {!adv.contactName && !adv.contactEmail ? (
                            <span className="text-[var(--admin-muted)]/50">—</span>
                          ) : null}
                        </td>
                        <td data-label="Status" className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              adv.status === "ACTIVE"
                                ? "bg-[var(--admin-success-surface)] text-[var(--admin-success)] border border-[var(--admin-success)]/30"
                                : adv.status === "SUSPENDED"
                                ? "bg-[var(--admin-danger-surface)] text-[var(--admin-danger)] border border-[var(--admin-danger)]/30"
                                : "bg-[var(--admin-control)] text-[var(--admin-muted)] border border-[var(--admin-border)]"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                adv.status === "ACTIVE"
                                  ? "bg-[var(--admin-success)]"
                                  : adv.status === "SUSPENDED"
                                  ? "bg-[var(--admin-danger)]"
                                  : "bg-[var(--admin-muted)]"
                              }`}
                            />
                            <span>{adv.status}</span>
                          </span>
                        </td>
                        <td data-label="Actions" className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => handleOpenAdvertiserModal(adv)}
                            className="px-2.5 py-1 rounded-md bg-[var(--admin-control)] text-xs text-[var(--admin-text)] hover:text-[var(--admin-text)] border border-[var(--admin-border)] transition cursor-pointer"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Extracted Modals */}
        <AdvertiserModal
          isOpen={showAdvertiserModal}
          onClose={() => setShowAdvertiserModal(false)}
          editingAdvertiser={editingAdvertiser}
          advertiserForm={advertiserForm}
          setAdvertiserForm={setAdvertiserForm}
          onSave={handleSaveAdvertiser}
        />

        <CampaignModal
          isOpen={showCampaignModal}
          onClose={() => setShowCampaignModal(false)}
          editingCampaign={editingCampaign}
          campaignForm={campaignForm}
          setCampaignForm={setCampaignForm}
          advertisers={advertisers}
          allPlacements={ALL_PLACEMENTS}
          onSave={handleSaveCampaign}
        />

        <CreativesModal
          activeCampaignCreatives={activeCampaignCreatives}
          onCloseList={() => setActiveCampaignCreatives(null)}
          creativesList={creativesList}
          onOpenCreateCreative={() => {
            setError(null);
            setCreativeForm({
              type: "IMAGE",
              headline: "",
              body: "",
              destinationUrl: "",
              altText: "",
              mediaUrl: ""
            });
            setShowCreativeModal(true);
          }}
          showCreativeModal={showCreativeModal}
          onCloseCreateCreative={() => setShowCreativeModal(false)}
          creativeForm={creativeForm}
          setCreativeForm={setCreativeForm}
          error={error}
          onSaveCreative={handleSaveCreative}
        />
      </div>
  );
}

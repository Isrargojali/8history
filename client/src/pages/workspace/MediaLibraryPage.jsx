// client/src/pages/workspace/MediaLibraryPage.jsx

import React, { useState, useEffect, useContext, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { WorkspaceContext } from "../../context/WorkspaceContext";
import {
  getMyMedia,
  getMediaMetrics,
  updateMedia,
  deleteMedia
} from "../../features/media/api/mediaApi";
import MediaUploadModal from "../../features/media/components/MediaUploadModal";
import {
  FaCloudUploadAlt,
  FaSearch,
  FaImage,
  FaTrash,
  FaEdit,
  FaCopy,
  FaCheck,
  FaExternalLinkAlt,
  FaExclamationTriangle,
  FaTimes,
} from "react-icons/fa";

export default function MediaLibraryPage() {
  const { activeWorkspace } = useContext(WorkspaceContext);
  const [searchParams] = useSearchParams();

  // Organization context if active or from query param
  const orgIdFromParam = searchParams.get("org");
  const isOrgWorkspace = activeWorkspace?.type === "organization" && Boolean(activeWorkspace?.orgId);
  const effectiveOrgId = isOrgWorkspace ? activeWorkspace.orgId : orgIdFromParam || null;

  const [assets, setAssets] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTypeFilter, setSelectedTypeFilter] = useState("ALL");

  // Modals state
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [viewingAsset, setViewingAsset] = useState(null);
  const [deletingAsset, setDeletingAsset] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  // Edit metadata form state
  const [editForm, setEditForm] = useState({
    altText: "",
    isDecorative: false,
    caption: "",
    credit: "",
    licenseType: "UNKNOWN",
    copyrightHolder: "",
    sourceUrl: ""
  });
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = { limit: 100 };
      if (effectiveOrgId) {
        params.organizationId = effectiveOrgId;
      }
      if (selectedTypeFilter !== "ALL") {
        params.usageType = selectedTypeFilter;
      }

      const [mediaRes, metricsRes] = await Promise.all([
        getMyMedia(params),
        getMediaMetrics(effectiveOrgId ? { organizationId: effectiveOrgId } : {})
      ]);

      setAssets(mediaRes.assets || []);
      setMetrics(metricsRes.metrics || null);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load media assets.");
    } finally {
      setLoading(false);
    }
  }, [effectiveOrgId, selectedTypeFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleOpenEdit = (asset) => {
    setEditingAsset(asset);
    setEditForm({
      altText: asset.altText || "",
      isDecorative: Boolean(asset.isDecorative),
      caption: asset.caption || "",
      credit: asset.credit || "",
      licenseType: asset.rights?.licenseType || "UNKNOWN",
      copyrightHolder: asset.rights?.copyrightHolder || "",
      sourceUrl: asset.rights?.sourceUrl || ""
    });
    setEditError("");
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingAsset) return;
    try {
      setIsSavingEdit(true);
      setEditError("");
      const updated = await updateMedia(editingAsset._id, editForm);
      setAssets((prev) =>
        prev.map((a) => (a._id === editingAsset._id ? updated.asset : a))
      );
      setEditingAsset(null);
    } catch (err) {
      setEditError(err.response?.data?.error || "Failed to update media metadata.");
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingAsset) return;
    try {
      setIsDeleting(true);
      setDeleteError("");
      await deleteMedia(deletingAsset._id);
      setAssets((prev) => prev.filter((a) => a._id !== deletingAsset._id));
      setDeletingAsset(null);
      // Refresh metrics after deletion
      const metricsRes = await getMediaMetrics(effectiveOrgId ? { organizationId: effectiveOrgId } : {});
      setMetrics(metricsRes.metrics || null);
    } catch (err) {
      setDeleteError(
        err.response?.data?.error ||
        "Failed to delete media asset. If it is referenced by a published article, it cannot be deleted."
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCopyUrl = (asset) => {
    const url = asset.variants?.large?.url || asset.publicUrl;
    navigator.clipboard.writeText(url);
    setCopiedId(asset._id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const formatBytes = (bytes) => {
    if (!bytes || bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const filteredAssets = assets.filter((asset) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      (asset.originalFilename && asset.originalFilename.toLowerCase().includes(q)) ||
      (asset.altText && asset.altText.toLowerCase().includes(q)) ||
      (asset.caption && asset.caption.toLowerCase().includes(q)) ||
      (asset.credit && asset.credit.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-5">
      {/* Page Title & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1>Media library</h1>
        </div>

        <button
          type="button"
          onClick={() => setIsUploadModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm hover:shadow transition"
        >
          <FaCloudUploadAlt className="text-base" />
          <span>Upload image</span>
        </button>
      </div>

      {/* Storage Metrics Banner */}
      {metrics && <p className="text-sm text-slate-600">
        {metrics.totalCount} {metrics.totalCount === 1 ? "image" : "images"} · {formatBytes(metrics.totalBytes)} used
      </p>}

      {/* Filter and Search Bar */}
      <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Usage Type Filters */}
        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-2 sm:pb-0">
          {[
            { key: "ALL", label: "All" },
            { key: "ARTICLE_IMAGE", label: "Stories" },
            { key: "ARTICLE_COVER", label: "Covers" },
            { key: "ORGANIZATION_LOGO", label: "Logos" },
            { key: "ARCHIVAL_IMAGE", label: "Archival" }
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSelectedTypeFilter(tab.key)}
              className={`px-2 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                selectedTypeFilter === tab.key
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search input */}
        <div className="relative w-full sm:w-64">
          <FaSearch className="absolute left-3 top-2.5 text-slate-400 text-xs" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search images"
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Media Grid or Empty State */}
      <div className="mt-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-3"></div>
            <p className="text-xs">Loading media assets...</p>
          </div>
        ) : error ? (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm">
            {error}
          </div>
        ) : filteredAssets.length === 0 ? (
          <div className="text-center py-16 bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-8">
            <FaImage className="mx-auto text-4xl text-slate-300 mb-3" />
            <h3 className="text-base font-serif font-bold text-slate-900">
              No images found
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              Upload an image or try another filter.
            </p>
            <button
              type="button"
              onClick={() => setIsUploadModalOpen(true)}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 transition"
            >
              <FaCloudUploadAlt />
              <span>Upload your first image</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {filteredAssets.map((asset) => {
              const thumbUrl = asset.variants?.thumbnail?.url || asset.publicUrl;
              return (
                <div
                  key={asset._id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition flex flex-col group"
                >
                  {/* Image Thumbnail with Overlay */}
                  <div
                    onClick={() => setViewingAsset(asset)}
                    className="relative aspect-video w-full bg-slate-100 cursor-pointer overflow-hidden flex items-center justify-center"
                  >
                    <img
                      src={thumbUrl}
                      alt={asset.altText || asset.originalFilename}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    <div className="absolute top-2 right-2 bg-slate-900/80 backdrop-blur-sm text-slate-200 text-[10px] px-2 py-0.5 rounded font-mono">
                      {asset.mimeType.replace("image/", "").toUpperCase()}
                    </div>
                    {asset.isDecorative && (
                      <div className="absolute top-2 left-2 bg-amber-500/90 text-white text-[10px] px-1.5 py-0.5 rounded font-medium">
                        Decorative
                      </div>
                    )}
                  </div>

                  {/* Metadata Content */}
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-900 truncate" title={asset.originalFilename}>
                        {asset.originalFilename}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">
                        {asset.altText ? `Alt: ${asset.altText}` : "(No alt text specified)"}
                      </p>
                      {asset.credit && (
                        <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                          Credit: {asset.credit}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span>{formatBytes(asset.sizeBytes)}</span>
                      <span>{new Date(asset.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(asset)}
                      title="Copy Public URL"
                      className="p-1.5 text-slate-500 hover:text-blue-600 rounded hover:bg-slate-200 transition"
                    >
                      {copiedId === asset._id ? (
                        <FaCheck className="text-emerald-500" />
                      ) : (
                        <FaCopy />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(asset)}
                      title="Edit Metadata"
                      className="p-1.5 text-slate-500 hover:text-slate-800 rounded hover:bg-slate-200 transition"
                    >
                      <FaEdit />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeletingAsset(asset);
                        setDeleteError("");
                      }}
                      title="Delete Image"
                      className="p-1.5 text-slate-400 hover:text-rose-500 rounded hover:bg-slate-200 transition"
                    >
                      <FaTrash />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Upload Modal */}
      {isUploadModalOpen && (
        <MediaUploadModal
          isOpen={isUploadModalOpen}
          onClose={() => setIsUploadModalOpen(false)}
          onSuccess={() => {
            setIsUploadModalOpen(false);
            fetchData();
          }}
          organizationId={effectiveOrgId}
          initialUsageType="ARTICLE_IMAGE"
        />
      )}

      {/* Edit Metadata Modal */}
      {editingAsset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-metadata-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-4 sm:p-6 shadow-2xl animate-fadeIn max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 id="edit-metadata-title" className="text-lg font-serif font-bold text-slate-900">
                Edit image details
              </h3>
              <button
                type="button"
                onClick={() => setEditingAsset(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <FaTimes />
              </button>
            </div>

            {editError && (
              <div className="mt-3 p-3 bg-rose-50 text-rose-700 text-xs rounded-lg">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alt text
                </label>
                <input
                  type="text"
                  disabled={editForm.isDecorative}
                  value={editForm.altText}
                  onChange={(e) => setEditForm({ ...editForm, altText: e.target.value })}
                  placeholder="Describe the content of the image..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-800 disabled:opacity-50"
                />
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="edit-decorative"
                    checked={editForm.isDecorative}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setEditForm({
                        ...editForm,
                        isDecorative: checked,
                        altText: checked ? "" : editForm.altText
                      });
                    }}
                    className="rounded text-blue-600 focus:ring-blue-600"
                  />
                  <label htmlFor="edit-decorative" className="text-xs text-slate-500">
                    Mark as decorative (empty alt text)
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Caption
                </label>
                <input
                  type="text"
                  value={editForm.caption}
                  onChange={(e) => setEditForm({ ...editForm, caption: e.target.value })}
                  placeholder="e.g. Baltit Fort, Karimabad, Hunza"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Credit / Attributed Author
                </label>
                <input
                  type="text"
                  value={editForm.credit}
                  onChange={(e) => setEditForm({ ...editForm, credit: e.target.value })}
                  placeholder="e.g. Ali Karim / 8bloggen"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    License Type
                  </label>
                  <select
                    value={editForm.licenseType}
                    onChange={(e) => setEditForm({ ...editForm, licenseType: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-800"
                  >
                    <option value="UNKNOWN">Unknown</option>
                    <option value="OWNED">Original Work</option>
                    <option value="PERMISSION_GRANTED">Permission Granted</option>
                    <option value="CC_BY">CC BY</option>
                    <option value="CC_BY_SA">CC BY-SA</option>
                    <option value="CC0">CC0</option>
                    <option value="PUBLIC_DOMAIN">Public Domain</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Copyright Holder
                  </label>
                  <input
                    type="text"
                    value={editForm.copyrightHolder}
                    onChange={(e) => setEditForm({ ...editForm, copyrightHolder: e.target.value })}
                    placeholder="Name / Entity"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-800"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingAsset(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition disabled:opacity-50"
                >
                  {isSavingEdit ? "Saving..." : "Save Metadata"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingAsset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-2xl animate-fadeIn">
            <div className="flex items-center gap-3 text-rose-600 mb-3">
              <FaExclamationTriangle className="text-2xl" />
              <h3 className="text-base font-serif font-bold text-slate-900">
                Delete image?
              </h3>
            </div>

            <p className="text-xs text-slate-600">
              Are you sure you want to delete <span className="font-semibold">{deletingAsset.originalFilename}</span>?
              Media referenced by any published article cannot be deleted to preserve revision integrity.
            </p>

            {deleteError && (
              <div className="mt-3 p-3 bg-rose-50 text-rose-700 text-xs rounded-lg">
                {deleteError}
              </div>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeletingAsset(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Full Asset Modal */}
      {viewingAsset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setViewingAsset(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full p-6 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-3 border-b border-slate-200">
              <h3 className="text-sm font-bold text-slate-900 truncate">
                {viewingAsset.originalFilename}
              </h3>
              <button
                type="button"
                onClick={() => setViewingAsset(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <FaTimes />
              </button>
            </div>

            <div className="mt-4 max-h-[60vh] overflow-hidden flex items-center justify-center bg-slate-100 rounded-lg">
              <img
                src={viewingAsset.variants?.large?.url || viewingAsset.publicUrl}
                alt={viewingAsset.altText || viewingAsset.originalFilename}
                className="max-h-[60vh] w-auto object-contain"
              />
            </div>

            <div className="mt-4 text-xs space-y-1 text-slate-600">
              <p><span className="font-semibold text-slate-900">Alt text:</span> {viewingAsset.altText || "(None)"}</p>
              {viewingAsset.caption && <p><span className="font-semibold text-slate-900">Caption:</span> {viewingAsset.caption}</p>}
              {viewingAsset.credit && <p><span className="font-semibold text-slate-900">Credit:</span> {viewingAsset.credit}</p>}
              <p><span className="font-semibold text-slate-900">Dimensions:</span> {viewingAsset.width} × {viewingAsset.height} px ({formatBytes(viewingAsset.sizeBytes)})</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

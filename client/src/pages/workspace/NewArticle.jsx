import React, { useState, useEffect, useContext, useRef } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";
import { WorkspaceContext } from "../../context/WorkspaceContext";
import { getCategories, createArticle, submitArticle } from "../../features/articles/api/articleApi";
import CategorySelector from "../../features/articles/components/CategorySelector";
import ArticleEditor from "../../features/articles/components/ArticleEditor";
import AiAssistantPanel from "../../features/aiAssistant/components/AiAssistantPanel";
import SourceList from "../../features/articles/components/sources/SourceList";
import SubmissionReadiness from "../../features/articles/components/SubmissionReadiness";
import MediaPickerModal from "../../features/media/components/MediaPickerModal";
import {
  FaArrowLeft,
  FaCheckCircle,
  FaExclamationCircle,
  FaCamera,
  FaTimes,
  FaImage
} from "react-icons/fa";

export default function NewArticle() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useContext(AuthContext);
  const { activeWorkspace, organizations } = useContext(WorkspaceContext);
  const editorRef = useRef(null);

  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);

  // Form State (supports recovery pre-filling from rejected article)
  const [title, setTitle] = useState(location.state?.initialTitle || "");
  const [categoryId, setCategoryId] = useState(location.state?.initialCategoryId || "");
  const [summary, setSummary] = useState(location.state?.initialSummary || "");
  const [contentHTML, setContentHTML] = useState(location.state?.initialContentHTML || "<p></p>");
  const [sources, setSources] = useState(location.state?.initialSources || []);
  const [coverMedia, setCoverMedia] = useState(null);
  const [mediaPickerMode, setMediaPickerMode] = useState(null); // "cover" | "body"

  // Publishing as identity (personal vs organization)
  const [selectedOrgId, setSelectedOrgId] = useState(
    activeWorkspace?.type === "organization" && activeWorkspace.orgId
      ? activeWorkspace.orgId
      : ""
  );

  // UI / Action state
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [serverErrors, setServerErrors] = useState([]);
  const [submittedArticle, setSubmittedArticle] = useState(null);

  useEffect(() => {
    async function loadTaxonomy() {
      try {
        setLoadingCategories(true);
        const data = await getCategories();
        setCategories(data);
        if (data.length) setCategoryId(current => current || data[0]._id);
      } catch (err) {
        console.error("Failed to fetch controlled categories:", err);
        setErrorMessage("Could not load categories. Refresh to retry.");
      } finally {
        setLoadingCategories(false);
      }
    }
    loadTaxonomy();
  }, []);

  // Save Draft (permissive: allows 0 sources, incomplete content)
  const handleSaveDraft = async () => {
    setErrorMessage(null);
    setServerErrors([]);

    if (!title.trim()) {
      setErrorMessage("Please enter an article title before saving a draft.");
      return;
    }

    if (!categoryId) {
      setErrorMessage("Choose a category.");
      return;
    }

    try {
      setIsSaving(true);
      const res = await createArticle({
        title: title.trim(),
        categoryId,
        summary: summary.trim(),
        contentHTML: contentHTML.trim() ? contentHTML : "<p></p>",
        sources,
        coverMediaId: coverMedia?._id || undefined,
        organizationId: selectedOrgId || undefined,
        publicBylineType: selectedOrgId ? "organization" : "contributor"
      });

      // Redirect to edit page with newly created draft ID
      const articleId = res.article?._id || res.article?.id;
      navigate(`/workspace/articles/${articleId}/edit`, {
        state: { flashMessage: "Draft saved." }
      });
    } catch (err) {
      console.error("Failed to save draft:", err);
      const msg = err.response?.data?.error || err.message || "Failed to save draft.";
      setErrorMessage(msg);
      if (err.response?.data?.details) {
        setServerErrors(err.response.data.details);
      }
    } finally {
      setIsSaving(false);
    }
  };

  // Submit Article (strict: requires title, category, content, 2+ valid sources)
  const handleSubmitArticle = async () => {
    setErrorMessage(null);
    setServerErrors([]);

    if (!title.trim()) {
      setErrorMessage("Article title is required before submission.");
      return;
    }

    if (!categoryId) {
      setErrorMessage("Category selection is required before submission.");
      return;
    }

    if (sources.length < 2) {
      setErrorMessage("At least two verified sources are required before submitting.");
      return;
    }

    if (coverMedia && !coverMedia.isDecorative && !coverMedia.altText?.trim()) {
      setErrorMessage("Cover image requires descriptive alt text for accessibility before submission.");
      return;
    }

    let articleId;
    try {
      setIsSubmitting(true);
      // 1. Create the article draft
      const createRes = await createArticle({
        title: title.trim(),
        categoryId,
        summary: summary.trim(),
        contentHTML,
        sources,
        coverMediaId: coverMedia?._id || undefined,
        organizationId: selectedOrgId || undefined,
        publicBylineType: selectedOrgId ? "organization" : "contributor"
      });

      articleId = createRes.article?._id || createRes.article?.id;

      // 2. Submit into editorial boundary
      const submitRes = await submitArticle(articleId);
      setSubmittedArticle(submitRes.article);
    } catch (err) {
      console.error("Submission failed:", err);
      const responseData = err.response?.data;
      if (articleId) {
        navigate(`/workspace/articles/${articleId}/edit`, {
          replace: true,
          state: {
            submissionError: responseData?.error || "Could not confirm submission. Your article has been saved.",
            submissionErrors: responseData?.errors || []
          }
        });
        return;
      }
      if (responseData?.errors) {
        setServerErrors(responseData.errors);
        setErrorMessage("Submission rejected. Please review the checklist requirements.");
      } else {
        setErrorMessage(responseData?.error || err.message || "Submission failed.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Post-submission success screen
  if (submittedArticle) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4 text-center space-y-6">
        <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto text-2xl shadow-xs">
          <FaCheckCircle />
        </div>

        <div>
          <h1 className="text-2xl font-bold font-editorial text-slate-900">
            Submitted for review
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-lg mx-auto leading-relaxed">
            Our editors will review <strong>“{title}”</strong> and its sources.
          </p>
        </div>

        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <Link
            to="/workspace/articles"
            className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-xs"
          >
            My stories
          </Link>
          <Link
            to="/workspace"
            className="px-5 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
          >
            Workspace Overview
          </Link>
        </div>
      </div>
    );
  }

  const activeOrg = organizations.find((o) => (o._id || o.id) === selectedOrgId);
  const publishingAs = selectedOrgId && activeOrg
    ? { name: activeOrg.name, isOrg: true }
    : { name: user?.name || "Personal Contributor", isOrg: false };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <h1 className="sr-only">New story</h1>
      {/* Top Navigation & Status */}
      <div className="flex items-center justify-between">
        <Link
          to="/workspace/articles"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition"
        >
          <FaArrowLeft className="text-[10px]" />
          <span>My stories</span>
        </Link>

        <button type="button" className="home-button min-h-11 disabled:opacity-50" disabled={isSaving || isSubmitting} onClick={handleSaveDraft}>
          {isSaving ? "Saving…" : "Save draft"}
        </button>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2.5" role="alert">
          <FaExclamationCircle className="mt-0.5 shrink-0 text-red-600 text-sm" />
          <div>
            <span className="font-bold">{errorMessage}</span>
          </div>
        </div>
      )}

      {/* Editor Page Structure per Part 7 */}
      <div className="space-y-6">
        {/* Section 1: Title, Category, Summary & Publish as */}
        <section className="p-6 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-5">
          {/* Article title */}
          <div>
            <label htmlFor="article-title" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              id="article-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give your story a title"
              className="w-full text-xl sm:text-2xl font-bold font-editorial text-slate-900 placeholder:text-slate-300 border-0 border-b border-slate-200 pb-2 focus:ring-0 focus:border-blue-600 transition outline-none"
            />

          </div>

          {organizations.length > 0 && (
            <label className="flex items-center gap-3 text-sm font-medium">
              Byline
              <select className="min-h-11 flex-1 rounded-lg border border-slate-200 bg-white px-3"
                name="publishing-as" value={selectedOrgId} onChange={event => setSelectedOrgId(event.target.value)}>
                <option value="">{user?.name || "Personal"} · Personal</option>
                {organizations.map(org => <option key={org._id || org.id} value={org._id || org.id}>{org.name} · Organization</option>)}
              </select>
            </label>
          )}

          {/* Controlled Category Selection */}
          <CategorySelector
            categories={categories}
            selectedCategoryId={categoryId}
            onChange={(id) => setCategoryId(id)}
            disabled={loadingCategories}
          />

          <ArticleEditor
            ref={editorRef}
            content={contentHTML}
            onChange={(html) => setContentHTML(html)}
            onOpenMediaPicker={() => setMediaPickerMode("body")}
          />
          <AiAssistantPanel editorRef={editorRef} sources={sources} />
        </section>

        <section className="p-6 rounded-2xl bg-white border border-slate-200 space-y-5">
          {/* Summary / Lead Abstract */}
          <div>
            <div className="flex items-baseline justify-between mb-1">
              <label htmlFor="article-summary" className="block text-xs font-bold text-slate-700">
                Summary
              </label>
              <span className="text-[11px] text-slate-400">1–3 sentences</span>
            </div>
            <textarea
              id="article-summary"
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="What is your story about?"
              className="w-full p-3 text-xs sm:text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
            />
          </div>

          {/* Cover Image UI (Part 23) */}
          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <label className="block text-xs font-bold text-slate-700">
                Cover image (optional)
              </label>
              <span className="text-[11px] text-slate-400">Featured visual / header</span>
            </div>

            {coverMedia ? (
              <div className="relative rounded-lg overflow-hidden border border-slate-300 bg-white">
                <div className="aspect-video max-h-56 w-full bg-slate-100 flex items-center justify-center overflow-hidden">
                  <img
                    src={coverMedia.variants?.large?.url || coverMedia.publicUrl}
                    alt={coverMedia.altText || coverMedia.originalFilename}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3 flex items-center justify-between text-xs">
                  <div className="min-w-0 pr-3">
                    <p className="font-semibold text-slate-800 truncate">{coverMedia.originalFilename}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      Alt: {coverMedia.isDecorative ? "Decorative (empty)" : coverMedia.altText || "(No alt text specified)"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setMediaPickerMode("cover")}
                      className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition"
                    >
                      Change
                    </button>
                    <button
                      type="button"
                      onClick={() => setCoverMedia(null)}
                      className="px-2.5 py-1 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded transition"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setMediaPickerMode("cover")}
                className="w-full py-4 border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-lg flex items-center justify-center gap-2 text-xs font-semibold text-slate-600 hover:text-blue-600 hover:bg-white transition"
              >
                <FaCamera className="text-slate-400 text-sm" />
                <span>Add cover</span>
              </button>
            )}
          </div>
        </section>

        {/* Section 3: Sources & Evidence Management */}
        <section className="p-6 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <SourceList
            sources={sources}
            onChange={(newSources) => setSources(newSources)}
          />
        </section>

        {/* Section 4: Submission Readiness & Action Panel */}
        <section>
          <SubmissionReadiness
            title={title}
            categoryId={categoryId}
            contentHTML={contentHTML}
            sources={sources}
            status="DRAFT"
            publishingAs={publishingAs}
            onSaveDraft={handleSaveDraft}
            onSubmit={handleSubmitArticle}
            isSaving={isSaving}
            isSubmitting={isSubmitting}
            serverErrors={serverErrors}
          />
        </section>
      </div>

      {/* Media Picker Modal */}
      {mediaPickerMode && (
        <MediaPickerModal
          isOpen={Boolean(mediaPickerMode)}
          onClose={() => setMediaPickerMode(null)}
          onSelect={(asset) => {
            if (mediaPickerMode === "cover") {
              setCoverMedia(asset);
            } else if (mediaPickerMode === "body") {
              editorRef.current?.insertMediaAsset(asset);
            }
            setMediaPickerMode(null);
          }}
          organizationId={selectedOrgId || null}
          filterUsageType={mediaPickerMode === "cover" ? "ARTICLE_COVER" : "ARTICLE_IMAGE"}
          title={mediaPickerMode === "cover" ? "Choose cover" : "Insert image"}
        />
      )}
    </div>
  );
}

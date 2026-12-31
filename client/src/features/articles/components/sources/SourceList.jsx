// client/src/features/articles/components/sources/SourceList.jsx

import React, { useState } from "react";
import { FaGlobe, FaUserFriends, FaCheckCircle, FaExclamationCircle } from "react-icons/fa";
import SourceCard from "./SourceCard";
import WebSourceModal from "./WebSourceModal";
import OralSourceModal from "./OralSourceModal";

export default function SourceList({
  sources = [],
  onChange,
  disabled = false
}) {
  const [webModalOpen, setWebModalOpen] = useState(false);
  const [oralModalOpen, setOralModalOpen] = useState(false);
  const [editingSource, setEditingSource] = useState(null);

  const count = sources.length;
  const isSatisfied = count >= 2;

  const handleSaveWebSource = (sourceData) => {
    if (editingSource) {
      onChange(sources.map((s) => (s.sourceId === editingSource.sourceId ? sourceData : s)));
    } else {
      onChange([...sources, sourceData]);
    }
    setEditingSource(null);
  };

  const handleSaveOralSource = (sourceData) => {
    if (editingSource) {
      onChange(sources.map((s) => (s.sourceId === editingSource.sourceId ? sourceData : s)));
    } else {
      onChange([...sources, sourceData]);
    }
    setEditingSource(null);
  };

  const handleRemoveSource = (sourceId) => {
    onChange(sources.filter((s) => s.sourceId !== sourceId));
  };

  const handleStartEdit = (source) => {
    setEditingSource(source);
    if (source.type === "web") {
      setWebModalOpen(true);
    } else {
      setOralModalOpen(true);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header and Requirement Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-900">
              Sources
            </h3>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                isSatisfied
                  ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                  : "bg-amber-50 text-amber-800 border-amber-300"
              }`}
            >
              {isSatisfied ? (
                <>
                  <FaCheckCircle className="text-[10px]" aria-hidden="true" />
                  {count} / 2
                </>
              ) : (
                <>
                  <FaExclamationCircle className="text-[10px]" aria-hidden="true" />
                  {count} / 2
                </>
              )}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {isSatisfied
              ? "Source minimum met."
              : `Add ${2 - count} more ${count === 1 ? "source" : "sources"} before submitting this article.`}
          </p>
        </div>

        {/* Action Buttons */}
        {!disabled && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingSource(null);
                setWebModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition shadow-2xs cursor-pointer"
            >
              <FaGlobe aria-hidden="true" />
              <span>Web source</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingSource(null);
                setOralModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 transition shadow-2xs cursor-pointer"
            >
              <FaUserFriends aria-hidden="true" />
              <span>Oral source</span>
            </button>
          </div>
        )}
      </div>

      {/* Sources List */}
      {sources.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {sources.map((source) => (
            <SourceCard
              key={source.sourceId}
              source={source}
              onEdit={handleStartEdit}
              onRemove={handleRemoveSource}
              disabled={disabled}
            />
          ))}
        </div>
      )}

      {/* Web Source Modal */}
      <WebSourceModal
        isOpen={webModalOpen}
        onClose={() => {
          setWebModalOpen(false);
          setEditingSource(null);
        }}
        onSave={handleSaveWebSource}
        initialData={editingSource?.type === "web" ? editingSource : null}
        existingSources={sources}
      />

      {/* Oral Source Modal */}
      <OralSourceModal
        isOpen={oralModalOpen}
        onClose={() => {
          setOralModalOpen(false);
          setEditingSource(null);
        }}
        onSave={handleSaveOralSource}
        initialData={editingSource?.type === "oral" ? editingSource : null}
      />
    </div>
  );
}

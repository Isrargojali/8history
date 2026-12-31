import React from "react";

export default function CategorySelector({ categories = [], selectedCategoryId = "", onChange, disabled, error }) {
  return <div className="flex flex-wrap items-center gap-3">
    <label className="text-sm font-medium" htmlFor="story-category">Category</label>
    <select id="story-category" className="min-h-11 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm"
      value={selectedCategoryId} disabled={disabled || !categories.length} required
      onChange={event => onChange(event.target.value)}>
      {!selectedCategoryId && <option value="">{categories.length ? "Choose a category" : "No categories available"}</option>}
      {categories.map(category => <option key={category._id} value={category._id}>{category.name}</option>)}
    </select>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
  </div>;
}

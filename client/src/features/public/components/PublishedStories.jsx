import React from "react";
import { Link } from "react-router-dom";

const storyDate = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

export default function PublishedStories({ articles, children, emptyMessage = "No published stories yet." }) {
  return (
    <section id="published-stories" tabIndex={-1} aria-labelledby="published-heading"
      className="mx-auto w-full max-w-[calc(65ch+2.5rem)] scroll-mt-24 px-5 py-7 sm:py-10">
      <h2 id="published-heading">Published stories</h2>
      {articles.length ? <ul className="mt-4 divide-y divide-[#d2ddd2] border-y border-[#d2ddd2]">
        {articles.map(article => (
          <li key={article._id} className="py-5">
            <article>
              {article.category?.slug && <Link className="text-sm text-[#004c41] hover:underline"
                to={`/category/${article.category.slug}`}>{article.category.name}</Link>}
              <h3 className="mt-1"><Link to={`/articles/${article.slug}`}>{article.title}</Link></h3>
              {article.summary && <p className="mt-1 line-clamp-2">{article.summary}</p>}
              <div className="mt-2 flex flex-wrap gap-x-3 text-sm text-[#506274]">
                {article.contributor?.name && <span>By {article.contributor.name}</span>}
                {Number.isFinite(Date.parse(article.publishedAt)) && <time dateTime={article.publishedAt}>
                  {storyDate.format(new Date(article.publishedAt))}
                </time>}
                {article.sourceCount > 0 && <span>{article.sourceCount} cited {article.sourceCount === 1 ? "source" : "sources"}</span>}
                {article.hasOralSources && <span>Includes oral testimony</span>}
              </div>
            </article>
          </li>
        ))}
      </ul> : <p className="mt-3">{emptyMessage}</p>}
      {children}
    </section>
  );
}


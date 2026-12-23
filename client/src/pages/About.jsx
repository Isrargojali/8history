import React from "react";
import { Link } from "react-router-dom";
import SEO from "../components/common/SEO";

export default function About() {
  return (
    <>
      <SEO title="About 8bloggen | Stories from everywhere"
        description="8bloggen brings together personal stories and sourced articles from communities everywhere. Meet the people behind the writing and explore their sources."
        canonicalUrl="https://www.8bloggen.com/about" ogType="website" />

      <header className="border-b border-[#d2ddd2] bg-[#edf4ee] px-5 py-9 sm:py-14">
        <div className="mx-auto max-w-[65ch]">
          <span className="home-kicker">About 8bloggen</span>
          <h1>Stories from everywhere</h1>
          <p className="text-lg leading-relaxed">Every place has stories worth telling. On 8bloggen, people write about the places they know, the traditions they grew up with, and the things they’re still learning.</p>
        </div>
      </header>

      <div className="mx-auto max-w-[calc(65ch+2.5rem)] px-5 py-8 sm:py-12">
        <section aria-labelledby="community-stories">
          <h2 id="community-stories">In our own words</h2>
          <p className="mt-3">A family recipe might start with a note in the margin of a cookbook. A neighbourhood history might begin with a conversation at a bus stop. Our community stories give writers room to tell those experiences in their own voices.</p>
          <Link className="mt-2 inline-flex min-h-11 items-center text-[#004c41] underline underline-offset-4" to="/blogs">Read community stories</Link>
        </section>

        <section aria-labelledby="references" className="mt-6 border-t border-[#d2ddd2] pt-6">
          <h2 id="references">Follow the sources</h2>
          <p className="mt-3">Reference articles explore a subject through records, published work, and oral accounts. Each article includes its sources so you can follow a detail back to the book, website, or person it came from.</p>
          <Link className="mt-2 inline-flex min-h-11 items-center text-[#004c41] underline underline-offset-4" to="/search">Search stories and references</Link>
        </section>

        <section aria-labelledby="contribute" className="mt-6 border-t border-[#d2ddd2] pt-6">
          <h2 id="contribute">What would you like to share?</h2>
          <p className="mt-3">Wherever you live, you can contribute. Start with something you know well and the sources that helped you understand it.</p>
          <Link className="home-button mt-5 min-h-11" to="/workspace/articles/new">Contribute a reference</Link>
        </section>
      </div>
    </>
  );
}

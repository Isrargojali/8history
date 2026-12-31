import React, { useState } from "react";
import { Link } from "react-router-dom";
import SEO from "./SEO";

export default function AccountForm({ admin = false, signup = false, fields, fieldErrors = {}, error, errorRef, loading, onSubmit }) {
  const [showPassword, setShowPassword] = useState(false);
  const title = admin ? "Admin sign in" : signup ? "Create an account" : "Sign in";
  const description = admin ? "Sign in with your 8bloggen administrator account." : signup ? "Create a contributor account to write and submit stories." : "Sign in to your 8bloggen workspace.";

  return <>
    <SEO title={`${title} | 8bloggen`} description={description} noindex />
    <header className="border-b border-[#d2ddd2] bg-[#edf4ee] px-5 py-7 sm:py-10">
      <div className="mx-auto max-w-md">
        <h1 className="mb-2!">{title}</h1>
        <p>{admin ? description : signup ? "Start a draft and share a story from your community." : "Welcome back to your workspace."}</p>
      </div>
    </header>
    <div className="mx-auto max-w-[calc(28rem+2.5rem)] px-5 py-7 sm:py-10">
      <form aria-label={title} onSubmit={onSubmit} noValidate className="space-y-5">
        {fields.map(({ id, name, label, type, autoComplete, value, onChange, inputRef }) => {
          const isPassword = type === "password";
          const hint = isPassword && signup;
          return <div key={name}>
            <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>
            <div className="relative">
              <input id={id} name={name} type={isPassword && showPassword ? "text" : type}
                autoComplete={autoComplete} required ref={inputRef} value={value} disabled={loading}
                onChange={event => onChange(event.target.value)} aria-invalid={!!fieldErrors[name]}
                aria-describedby={[hint && "password-hint", fieldErrors[name] && id + "-error"].filter(Boolean).join(" ") || undefined}
                className={`min-h-12 w-full rounded-md border border-[#b9c8bd] bg-white px-3 py-2.5 text-base focus:outline-2 focus:outline-[#004c41] aria-[invalid=true]:border-rose-700 ${isPassword ? "pr-16" : ""}`} />
              {isPassword && <button type="button" aria-controls={id} aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 min-w-14 text-sm font-semibold text-[#004c41]"
                onClick={() => setShowPassword(!showPassword)}>{showPassword ? "Hide" : "Show"}</button>}
            </div>
            {hint && <p id="password-hint" className="mt-1 text-sm">Use at least 8 characters.</p>}
            {fieldErrors[name] && <span role="alert" id={id + "-error"} className="text-sm text-rose-800">{fieldErrors[name]}</span>}
          </div>;
        })}
        {error && <div ref={errorRef} tabIndex={-1} role="alert" className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">{error}</div>}
        {signup && <p className="text-sm">By signing up, you agree to 8bloggen’s editorial guidelines and source verification standards.</p>}
        <button type="submit" disabled={loading} className="home-button min-h-12 w-full justify-center disabled:opacity-60">
          {loading ? (signup ? "Creating account…" : "Signing in…") : admin ? "Sign in" : title}
        </button>
      </form>
      <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-[#d2ddd2] pt-3 text-sm">
        {!admin && <p>{signup ? "Already have an account? " : "New to 8bloggen? "}
          <Link className="inline-flex min-h-11 items-center text-[#004c41] underline underline-offset-4" to={signup ? "/login" : "/signup"}>{signup ? "Sign in" : "Create an account"}</Link>
        </p>}
        {!signup && <Link className="inline-flex min-h-11 items-center text-[#004c41] underline underline-offset-4" to="/contact">Sign-in help</Link>}
      </div>
    </div>
  </>;
}

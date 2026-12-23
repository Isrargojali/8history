// client/src/pages/Contact.jsx

import React, { useState, useRef } from "react";
import api from "../api/axios";
import SEO from "../components/common/SEO";


const ENQUIRY_REASONS = [
  { value: "General", label: "General" },
  { value: "Corrections", label: "Corrections" },
  { value: "Contribution", label: "Contribution" },
  { value: "Organisation", label: "Organisation" }
];

export default function Contact() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    reason: "General",
    articleUrl: "",
    message: "",
    website: ""
  });

  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle"); // 'idle' | 'submitting' | 'success' | 'error'
  const [serverMessage, setServerMessage] = useState("");

  const nameInputRef = useRef(null);
  const emailInputRef = useRef(null);
  const reasonSelectRef = useRef(null);
  const articleUrlInputRef = useRef(null);
  const messageInputRef = useRef(null);
  const errorSummaryRef = useRef(null);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Please enter your name.";
    } else if (formData.name.trim().length > 100) {
      newErrors.name = "Name must not exceed 100 characters.";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email.trim()) {
      newErrors.email = "Please enter your email address.";
    } else if (!emailRegex.test(formData.email.trim())) {
      newErrors.email = "Please enter a valid email address.";
    }

    if (!formData.reason) {
      newErrors.reason = "Please select a reason for your enquiry.";
    }

    if (formData.articleUrl.trim()) {
      const trimmedUrl = formData.articleUrl.trim();
      if (trimmedUrl.length > 1000) {
        newErrors.articleUrl = "Article link must not exceed 1000 characters.";
      } else {
        try {
          const parsed = new URL(trimmedUrl);
          if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
            newErrors.articleUrl = "Please enter a valid link starting with http:// or https://.";
          }
        } catch {
          newErrors.articleUrl = "Please enter a valid URL (e.g. https://www.8bloggen.com/articles/sample).";
        }
      }
    }

    if (!formData.message.trim()) {
      newErrors.message = "Please enter your message.";
    } else if (formData.message.trim().length < 20) {
      newErrors.message = "Message must be at least 20 characters in length.";
    } else if (formData.message.trim().length > 5000) {
      newErrors.message = "Message must not exceed 5000 characters.";
    }

    return newErrors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (serverMessage && status === "error") {
      setStatus("idle");
      setServerMessage("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerMessage("");

    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setStatus("idle");

      // Shift focus to the first invalid field for keyboard & assistive technology users (R11, R22)
      if (validationErrors.name && nameInputRef.current) {
        nameInputRef.current.focus();
      } else if (validationErrors.email && emailInputRef.current) {
        emailInputRef.current.focus();
      } else if (validationErrors.reason && reasonSelectRef.current) {
        reasonSelectRef.current.focus();
      } else if (validationErrors.articleUrl && articleUrlInputRef.current) {
        articleUrlInputRef.current.focus();
      } else if (validationErrors.message && messageInputRef.current) {
        messageInputRef.current.focus();
      }
      return;
    }

    try {
      setStatus("submitting");
      setErrors({});

      const response = await api.post("/contact", {
        name: formData.name.trim(),
        email: formData.email.trim(),
        reason: formData.reason,
        articleUrl: formData.articleUrl.trim(),
        message: formData.message.trim(),
        website: formData.website
      });

      if (response.data && response.data.success) {
        setStatus("success");
        setServerMessage(
          response.data.message ||
            "Thank you — your message has reached the editorial team."
        );
        setFormData({
          name: "",
          email: "",
          reason: "General",
          articleUrl: "",
          message: "",
          website: ""
        });
      } else {
        throw new Error(response.data?.error || "Submission could not be completed.");
      }
    } catch (err) {
      setStatus("error");
      const errorMsg =
        err.response?.data?.error ||
        "Could not deliver your message due to a connection or server error. Please try again.";
      setServerMessage(errorMsg);
      setTimeout(() => {
        if (errorSummaryRef.current) {
          errorSummaryRef.current.focus();
        }
      }, 50);
    }
  };

  const submitting = status === "submitting";
  const fieldClass = "block w-full min-h-12 rounded-md border border-[#b9c8bd] bg-white px-3 py-2.5 text-base text-[#172630] focus:outline-2 focus:outline-[#004c41] aria-[invalid=true]:border-rose-700";
  const labelClass = "mb-1.5 block text-sm font-semibold";
  const fields = [
    { name: "name", label: "Name", type: "text", ref: nameInputRef, autoComplete: "name" },
    { name: "email", label: "Email address", type: "email", ref: emailInputRef, autoComplete: "email" }
  ];

  return (
    <>
      <SEO title="Contact 8bloggen" description="Contact the 8bloggen editorial team with a question, a correction, or an idea for a contribution."
        canonicalUrl="https://www.8bloggen.com/contact" ogType="website" />
      <header className="border-b border-[#d2ddd2] bg-[#edf4ee] px-5 py-8 sm:py-12">
        <div className="mx-auto max-w-[65ch]">
          <span className="home-kicker">Contact 8bloggen</span>
          <h1>Write to the editors</h1>
          <p className="text-lg leading-relaxed">Spotted a mistake in a story, or have a question about contributing? Send us a note.</p>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[calc(65ch+2.5rem)] px-5 py-7 sm:py-10">
        {status === "success" ? (
          <section aria-labelledby="contact-success">
            <h2 id="contact-success" role="status">Message received</h2>
            <p className="mt-2">Thank you for writing. If we need to follow up, we’ll use the email address you shared.</p>
            <button type="button" className="home-button mt-5 min-h-11" onClick={() => {
              setStatus("idle");
              setServerMessage("");
              requestAnimationFrame(() => nameInputRef.current?.focus());
            }}>Send another message</button>
          </section>
        ) : (
          <form onSubmit={handleSubmit} noValidate aria-label="Contact the editorial team" className="space-y-5">
            {status === "error" && <div ref={errorSummaryRef} tabIndex={-1} role="alert"
              className="rounded-md border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
              <strong>We couldn’t send your message.</strong> {serverMessage}
            </div>}
            <div hidden aria-hidden="true">
              <label htmlFor="contact-website">Leave this field empty</label>
              <input id="contact-website" name="website" tabIndex={-1} autoComplete="off"
                value={formData.website} onChange={handleChange} />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              {fields.map(({ name, label, type, ref, autoComplete }) => (
                <div key={name}>
                  <label htmlFor={`contact-${name}`} className={labelClass}>{label}</label>
                  <input ref={ref} id={`contact-${name}`} name={name} type={type} autoComplete={autoComplete} required
                    value={formData[name]} onChange={handleChange} disabled={submitting} className={fieldClass}
                    aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `contact-${name}-error` : undefined} />
                  {errors[name] && <span id={`contact-${name}-error`} role="alert" className="text-sm text-rose-800">{errors[name]}</span>}
                </div>
              ))}
            </div>
            <div>
              <label htmlFor="contact-reason" className={labelClass}>What’s your message about?</label>
              <select ref={reasonSelectRef} id="contact-reason" name="reason" required value={formData.reason}
                onChange={handleChange} disabled={submitting} className={fieldClass}>
                {ENQUIRY_REASONS.map(reason => <option key={reason.value} value={reason.value}>{reason.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="contact-article-url" className={labelClass}>Article link <span className="font-normal text-[#506274]">(optional)</span></label>
              <input ref={articleUrlInputRef} id="contact-article-url" name="articleUrl" type="url" placeholder="https://"
                value={formData.articleUrl} onChange={handleChange} disabled={submitting} className={fieldClass}
                aria-invalid={!!errors.articleUrl} aria-describedby={[errors.articleUrl && "contact-url-error",
                  formData.reason === "Corrections" && "contact-url-hint"].filter(Boolean).join(" ") || undefined} />
              {formData.reason === "Corrections" && <p id="contact-url-hint" className="mt-1 text-sm">A link helps us find the passage you’d like us to check.</p>}
              {errors.articleUrl && <span id="contact-url-error" role="alert" className="text-sm text-rose-800">{errors.articleUrl}</span>}
            </div>
            <div>
              <label htmlFor="contact-message" className={labelClass}>Message</label>
              <textarea ref={messageInputRef} id="contact-message" name="message" rows={5} required maxLength={5000}
                value={formData.message} onChange={handleChange} disabled={submitting} className={fieldClass}
                aria-invalid={!!errors.message} aria-describedby={errors.message ? "contact-message-error contact-length" : "contact-length"} />
              <div className="mt-1 flex justify-between gap-3 text-sm text-[#506274]">
                <span id="contact-length">At least 20 characters</span>
                <span className="tabular-nums">{formData.message.length} / 5000</span>
              </div>
              {errors.message && <span id="contact-message-error" role="alert" className="text-sm text-rose-800">{errors.message}</span>}
            </div>
            <div>
              <button type="submit" disabled={submitting} className="home-button min-h-12 w-full justify-center disabled:opacity-60 sm:w-auto">
                {submitting ? "Sending…" : "Send message"}
              </button>
              <p className="mt-3 text-sm">We use your details to reply to your message.</p>
            </div>
          </form>
        )}
      </div>
    </>
  );
}

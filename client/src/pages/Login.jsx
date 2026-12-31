// client/src/pages/Login.jsx

import React, { useState, useContext, useEffect, useRef } from "react";
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import axios from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import AccountForm from "../components/common/AccountForm";

function sanitizeReturnTo(url) {
  if (!url || typeof url !== "string") return null;
  // Must start with single slash, not protocol-relative double slash
  if (!url.startsWith("/") || url.startsWith("//")) return null;
  // Disallow backslashes and protocol injections
  if (url.includes("\\") || url.startsWith("/http:") || url.startsWith("/https:")) return null;
  return url;
}

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const emailInputRef = useRef(null);
  const passwordInputRef = useRef(null);
  const errorSummaryRef = useRef(null);

  const { user, login } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const rawReturnTo = searchParams.get("returnTo") || location.state?.from?.pathname;
  const returnTo = sanitizeReturnTo(rawReturnTo);

  // If already authenticated, redirect to appropriate destination (server-side role logic)
  useEffect(() => {
    if (user) {
      if (user.role === "admin" || user.isAdmin) {
        navigate(returnTo && returnTo.startsWith("/internal") ? returnTo : "/internal", { replace: true });
      } else if (user.role === "moderator") {
        navigate(returnTo && returnTo.startsWith("/internal/moderation") ? returnTo : "/internal/moderation", { replace: true });
      } else {
        navigate(returnTo && !returnTo.startsWith("/internal") ? returnTo : "/workspace", { replace: true });
      }
    }
  }, [user, navigate, returnTo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // Field-level validations on submit (R6)
    const errs = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errs.email = "Please enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errs.email = "Please enter a valid email address.";
    }

    if (!password) {
      errs.password = "Please enter your password.";
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      if (errs.email) {
        emailInputRef.current?.focus();
      } else if (errs.password) {
        passwordInputRef.current?.focus();
      }
      return;
    }

    setFieldErrors({});
    setLoading(true);

    try {
      const response = await axios.post("/auth/login", {
        email: trimmedEmail.toLowerCase(),
        password,
      });

      const { user: userData, token } = response.data;

      if (token && userData) {
        login(token, userData);

        // Role-based destination evaluated securely on response
        const isAdmin = userData.role === "admin" || userData.isAdmin === true;
        const isModerator = userData.role === "moderator";

        if (isAdmin) {
          const dest = returnTo && returnTo.startsWith("/internal") ? returnTo : "/internal";
          navigate(dest, { replace: true });
        } else if (isModerator) {
          const dest = returnTo && returnTo.startsWith("/internal/moderation") ? returnTo : "/internal/moderation";
          navigate(dest, { replace: true });
        } else {
          const dest = returnTo && !returnTo.startsWith("/internal") ? returnTo : "/workspace";
          navigate(dest, { replace: true });
        }
      }
    } catch (err) {
      const status = err.response?.status;
      const serverMsg = (err.response?.data?.error || err.response?.data?.message || "").toLowerCase();

      // Distinct calm rate limit error (R6)
      if (status === 429 || serverMsg.includes("too many") || serverMsg.includes("rate limit") || serverMsg.includes("wait")) {
        setError("Too many sign-in attempts. Please wait a few minutes before trying again.");
      } else if (status === 400 || status === 401 || serverMsg.includes("invalid") || serverMsg.includes("match") || serverMsg.includes("not found")) {
        // Plain language error without leaking whether email or password failed (R6)
        setError("That email or password doesn't match an account.");
      } else if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError("Unable to sign in right now. Please check your connection and try again.");
      }

      // Announce error and shift programmatic focus for screen readers & keyboard (R7)
      setTimeout(() => {
        errorSummaryRef.current?.focus();
      }, 50);
    } finally {
      setLoading(false);
    }
  };

  function updateField(name, setter, value) {
    setter(value);
    if (fieldErrors[name]) setFieldErrors(previous => ({ ...previous, [name]: "" }));
    if (error) setError("");
  }

  return <AccountForm admin={/^\/admin\/login\/?$/i.test(location.pathname)} onSubmit={handleSubmit} loading={loading} error={error} errorRef={errorSummaryRef}
    fieldErrors={fieldErrors} fields={[
      { id: "email", name: "email", label: "Email address", type: "email", autoComplete: "email",
        inputRef: emailInputRef, value: email, onChange: value => updateField("email", setEmail, value) },
      { id: "password", name: "password", label: "Password", type: "password", autoComplete: "current-password",
        inputRef: passwordInputRef, value: password, onChange: value => updateField("password", setPassword, value) }
    ]} />;
}

import React, { useState, useContext, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import AccountForm from "../components/common/AccountForm";

export default function Signup() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { user, login } = useContext(AuthContext);
  const navigate = useNavigate();

  // If already logged in, redirect to workspace
  useEffect(() => {
    if (user) {
      navigate("/workspace", { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setFieldErrors({ name: "Please enter your full name." });
      e.currentTarget.elements.namedItem("name").focus();
      return;
    }

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email.trim())) {
      setFieldErrors({ email: "Please enter a valid email address." });
      e.currentTarget.elements.namedItem("email").focus();
      return;
    }

    if (!password || password.length < 8) {
      setFieldErrors({ password: "Password must be at least 8 characters long." });
      e.currentTarget.elements.namedItem("password").focus();
      return;
    }

    setFieldErrors({});
    setLoading(true);

    try {
      const response = await axios.post("/auth/signup", {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });

      const { user: userData, token } = response.data;

      if (token && userData) {
        login(token, userData);
        navigate("/workspace", { replace: true });
      } else {
        navigate("/login", { replace: true });
      }
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.message || "Failed to create account. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  function updateField(setter, value) {
    setter(value);
    setError("");
    setFieldErrors({});
  }

  return <AccountForm signup onSubmit={handleSubmit} loading={loading} error={error} fieldErrors={fieldErrors} fields={[
    { id: "full-name", name: "name", label: "Name or byline", type: "text", autoComplete: "name",
      value: name, onChange: value => updateField(setName, value) },
    { id: "email-address", name: "email", label: "Email address", type: "email", autoComplete: "email",
      value: email, onChange: value => updateField(setEmail, value) },
    { id: "password", name: "password", label: "Password", type: "password", autoComplete: "new-password",
      value: password, onChange: value => updateField(setPassword, value) }
  ]} />;
}

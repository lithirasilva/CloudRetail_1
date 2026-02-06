import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { confirmRegistration, resendConfirmationCode } from "../services/cognito";

export default function VerifyEmail() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  
  // Get email from navigation state or allow manual entry
  const [email, setEmail] = useState(location.state?.email || "");
  const [showEmailInput, setShowEmailInput] = useState(!location.state?.email);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Email address is required");
      setShowEmailInput(true);
      return;
    }

    if (!code.trim()) {
      setError("Verification code is required");
      return;
    }

    if (code.length !== 6) {
      setError("Verification code must be 6 digits");
      return;
    }

    setLoading(true);
    try {
      await confirmRegistration(email.trim(), code.trim());
      setSuccess("Email verified successfully! Redirecting to login...");
      setTimeout(() => navigate("/login", { state: { message: "Email verified! You can now log in." } }), 2000);
    } catch (err) {
      if (err.code === "CodeMismatchException") {
        setError("Invalid verification code. Please try again.");
      } else if (err.code === "ExpiredCodeException") {
        setError("Code has expired. Please request a new one.");
      } else if (err.code === "UserNotFoundException") {
        setError("No account found with this email. Please register first.");
      } else if (err.code === "NotAuthorizedException") {
        setError("This account is already verified. Please log in.");
        setTimeout(() => navigate("/login"), 2000);
      } else {
        setError(err.message || "Verification failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setError("");
    setSuccess("");
    
    if (!email.trim()) {
      setError("Please enter your email address first");
      setShowEmailInput(true);
      return;
    }
    
    setResending(true);
    try {
      await resendConfirmationCode(email.trim());
      setSuccess("A new verification code has been sent to your email.");
      setShowEmailInput(false);
    } catch (err) {
      setError(err.message || "Failed to resend code. Please try again.");
    } finally {
      setResending(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-md mx-auto px-4 py-16"
    >
      <div className="bg-white rounded-2xl shadow-card p-8">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-primary-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-slate-800 mb-2">Verify your email</h1>
          {email && !showEmailInput ? (
            <>
              <p className="text-slate-500">
                We've sent a 6-digit verification code to
              </p>
              <p className="text-slate-700 font-medium mt-1">{email}</p>
            </>
          ) : (
            <p className="text-slate-500">
              Enter your email and the verification code sent to you
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm">
              {error}
            </div>
          )}
          {success && (
            <div className="p-3 rounded-xl bg-green-50 text-green-700 text-sm">
              {success}
            </div>
          )}

          {showEmailInput && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 outline-none transition"
                autoComplete="email"
                disabled={loading}
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Verification Code
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="Enter 6-digit code"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 outline-none transition text-center text-2xl tracking-widest font-mono"
              autoComplete="one-time-code"
              disabled={loading}
              maxLength={6}
            />
          </div>

          <button
            type="submit"
            disabled={loading || code.length !== 6 || !email.trim()}
            className="w-full py-3 rounded-xl bg-slate-800 text-white font-medium hover:bg-slate-700 transition disabled:opacity-50 shadow-soft"
          >
            {loading ? "Verifying..." : "Verify Email"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-slate-500 mb-2">Didn't receive the code?</p>
          <button
            onClick={handleResendCode}
            disabled={resending}
            className="text-primary-600 font-medium hover:underline text-sm disabled:opacity-50"
          >
            {resending ? "Sending..." : "Resend verification code"}
          </button>
        </div>

        {!showEmailInput && (
          <div className="mt-4 text-center">
            <button
              onClick={() => setShowEmailInput(true)}
              className="text-slate-500 hover:text-slate-700 text-sm"
            >
              Change email address
            </button>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-slate-500">
          Don't have an account?{" "}
          <Link to="/register" className="text-primary-600 font-medium hover:underline">
            Register
          </Link>
        </p>
      </div>
    </motion.div>
  );
}

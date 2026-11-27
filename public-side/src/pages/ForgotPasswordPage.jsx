import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Mail,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ForgotPasswordPage = () => {
  const { resetPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    document.title = 'Reset Password | AP Furniture';
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmittingRef.current || isSubmitting) return;

    if (!email.trim()) {
      setError('Email address is required');
      return;
    }
    if (!EMAIL_PATTERN.test(email.trim())) {
      setError('Enter a valid email address');
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setError('');

    try {
      await resetPassword(email);
      setSubmitted(true);
    } catch (err) {
      setError(err.message || 'Unable to process password reset request.');
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-[80vh] bg-[#FAF9F6] py-12 sm:py-16 flex items-center">
      <div className="container-custom max-w-md w-full">
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-200/70 shadow-card">
          <div className="text-center mb-8">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
              Account Recovery
            </span>
            <h1 className="font-serif text-3xl font-bold text-primary mt-2">
              Reset Password
            </h1>
            <p className="text-sm text-brandText-muted mt-2">
              Enter your registered email address and we will send reset instructions.
            </p>
          </div>

          {submitted ? (
            <div className="space-y-6">
              <div
                role="status"
                className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-start gap-3"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Check your inbox</p>
                  <p className="text-xs sm:text-sm text-emerald-800 mt-1 leading-relaxed">
                    If an account matches that email address, a password reset link has been sent. Please also check your spam folder.
                  </p>
                </div>
              </div>

              <Link
                to="/login"
                className="w-full btn-primary py-3.5 flex items-center justify-center gap-2 text-sm font-semibold shadow-soft"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Sign In</span>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {error && (
                <div
                  role="alert"
                  className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-800 flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="forgot-email"
                  className="block text-xs font-bold uppercase tracking-wider text-brandText mb-1.5"
                >
                  Email Address <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="forgot-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="you@example.com"
                    className={`w-full pl-10 pr-4 py-3 rounded-2xl border bg-[#FAF9F6] text-sm text-brandText placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                      error
                        ? 'border-red-400 focus:border-red-500'
                        : 'border-gray-200 focus:border-primary'
                    }`}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full btn-primary py-3.5 flex items-center justify-center gap-2 text-sm font-semibold shadow-soft disabled:opacity-50"
              >
                <span>{isSubmitting ? 'Sending Reset Link...' : 'Send Reset Link'}</span>
                {!isSubmitting && <ArrowRight className="w-4 h-4" />}
              </button>

              <div className="pt-4 border-t border-gray-100 text-center">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-primary hover:text-accent transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Sign In</span>
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </main>
  );
};

import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const AdminLoginPage = () => {
  const { adminLogin, isAdminAuthenticated, authError } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const fromLocation = location.state?.from;
  const redirectTarget =
    fromLocation?.pathname &&
    fromLocation.pathname.startsWith('/') &&
    fromLocation.pathname !== '/login' &&
    fromLocation.pathname !== '/admin/login'
      ? `${fromLocation.pathname}${fromLocation.search || ''}`
      : '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    document.title = 'Admin Sign In | AP Furniture';
  }, []);

  useEffect(() => {
    if (isAdminAuthenticated && !isSubmittingRef.current) {
      navigate(redirectTarget, { replace: true });
    }
  }, [isAdminAuthenticated, navigate, redirectTarget]);

  const validate = () => {
    const nextErrors = {};
    if (!email.trim()) {
      nextErrors.email = 'Administrator email address is required';
    } else if (!EMAIL_PATTERN.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address';
    }

    if (!password) {
      nextErrors.password = 'Password is required';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmittingRef.current || isSubmitting) return;
    if (!validate()) return;

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setErrors((prev) => ({ ...prev, general: undefined }));

    try {
      await adminLogin(email, password);
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        general: err.message || 'Unable to verify administrator credentials.',
      }));
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const displayGeneralError = errors.general || authError;

  return (
    <main className="min-h-screen bg-[#FAF9F6] text-[#252525] py-12 px-4 flex flex-col items-center justify-center">
      <div className="w-full max-w-md space-y-6">
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-200/80 shadow-card">
          <div className="text-center mb-8">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#EAE4D8]/70 border border-[#B99A62]/30 flex items-center justify-center text-[#244B3C] mb-4">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#B99A62]">
              AP Furniture Admin
            </span>
            <h1 className="font-serif text-3xl font-bold text-[#244B3C] mt-2">
              Administrator Sign In
            </h1>
            <p className="text-sm text-[#626262] mt-2">
              Sign in with your authorized AP Furniture administrator account.
            </p>
          </div>

          {displayGeneralError && (
            <div
              role="alert"
              className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-800 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              <span>{displayGeneralError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label
                htmlFor="admin-login-email"
                className="block text-xs font-bold uppercase tracking-wider text-[#252525] mb-1.5"
              >
                Email Address <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
                  }}
                  placeholder="admin@apfurniture.example"
                  className={`w-full pl-10 pr-4 py-3 rounded-2xl border bg-[#FAF9F6] text-sm text-[#252525] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#244B3C]/20 ${
                    errors.email
                      ? 'border-red-400 focus:border-red-500'
                      : 'border-gray-200 focus:border-[#244B3C]'
                  }`}
                />
              </div>
              {errors.email && (
                <p className="text-xs text-red-600 mt-1.5">{errors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="admin-login-password"
                className="block text-xs font-bold uppercase tracking-wider text-[#252525] mb-1.5"
              >
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
                  }}
                  placeholder="Enter administrator password"
                  className={`w-full pl-10 pr-11 py-3 rounded-2xl border bg-[#FAF9F6] text-sm text-[#252525] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#244B3C]/20 ${
                    errors.password
                      ? 'border-red-400 focus:border-red-500'
                      : 'border-gray-200 focus:border-[#244B3C]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-[#252525] rounded-lg"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-red-600 mt-1.5">{errors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 px-6 rounded-2xl bg-[#244B3C] hover:bg-[#19352A] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-soft disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <span>{isSubmitting ? 'Verifying Admin Session...' : 'Sign In to Dashboard'}</span>
              {!isSubmitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        </div>

        <p className="text-[11px] text-center text-[#626262]">
          AP Furniture standalone admin portal • Firebase project: furniture-website-62d5b
        </p>
      </div>
    </main>
  );
};

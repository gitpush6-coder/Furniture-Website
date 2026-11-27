import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LoginPage = () => {
  const { login, isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const fromLocation = location.state?.from;
  const redirectTarget =
    fromLocation?.pathname && fromLocation.pathname.startsWith('/')
      ? `${fromLocation.pathname}${fromLocation.search || ''}`
      : '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    document.title = 'Sign In | AP Furniture';
  }, []);

  useEffect(() => {
    if (isAuthenticated && !isSubmittingRef.current) {
      navigate(redirectTarget, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTarget]);

  const validate = () => {
    const nextErrors = {};
    if (!email.trim()) {
      nextErrors.email = 'Email address is required';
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
      const user = await login(email, password);
      addToast({
        title: 'Welcome Back',
        message: user.displayName
          ? `Signed in as ${user.displayName}.`
          : 'You are now signed in.',
        type: 'info',
      });
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        general: err.message || 'Invalid email or password.',
      }));
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-[80vh] bg-[#FAF9F6] py-12 sm:py-16 flex items-center">
      <div className="container-custom max-w-md w-full">
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-200/70 shadow-card">
          {/* Header */}
          <div className="text-center mb-8">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
              AP Furniture Account
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-primary mt-2">
              Welcome Back
            </h1>
            <p className="text-sm text-brandText-muted mt-2">
              {fromLocation?.pathname === '/checkout'
                ? 'Sign in to complete your Cash on Delivery checkout.'
                : 'Sign in to manage orders and track your deliveries.'}
            </p>
          </div>

          {errors.general && (
            <div
              role="alert"
              className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-800 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              <span>{errors.general}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {/* Email */}
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-bold uppercase tracking-wider text-brandText mb-1.5"
              >
                Email Address <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
                  }}
                  placeholder="you@example.com"
                  className={`w-full pl-10 pr-4 py-3 rounded-2xl border bg-[#FAF9F6] text-sm text-brandText placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                    errors.email
                      ? 'border-red-400 focus:border-red-500'
                      : 'border-gray-200 focus:border-primary'
                  }`}
                />
              </div>
              {errors.email && (
                <p className="text-xs text-red-600 mt-1.5">{errors.email}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-bold uppercase tracking-wider text-brandText"
                >
                  Password <span className="text-red-500">*</span>
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-primary hover:text-accent transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
                  }}
                  placeholder="Enter your password"
                  className={`w-full pl-10 pr-11 py-3 rounded-2xl border bg-[#FAF9F6] text-sm text-brandText placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                    errors.password
                      ? 'border-red-400 focus:border-red-500'
                      : 'border-gray-200 focus:border-primary'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-brandText rounded-lg"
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
              className="w-full btn-primary py-3.5 flex items-center justify-center gap-2 text-sm font-semibold shadow-soft disabled:opacity-50"
            >
              <span>{isSubmitting ? 'Signing In...' : 'Sign In'}</span>
              {!isSubmitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          {/* Footer Links */}
          <div className="mt-6 pt-6 border-t border-gray-100 text-center space-y-3">
            <p className="text-xs sm:text-sm text-brandText-muted">
              New to AP Furniture?{' '}
              <Link
                to="/register"
                state={location.state}
                className="font-bold text-primary hover:text-accent transition-colors"
              >
                Create an account
              </Link>
            </p>
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-brandText-muted">
              <ShieldCheck className="w-3.5 h-3.5 text-primary" />
              <span>Your shopping bag is preserved when you sign in.</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  User,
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

export const RegisterPage = () => {
  const { register, isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const fromLocation = location.state?.from;
  const redirectTarget =
    fromLocation?.pathname && fromLocation.pathname.startsWith('/')
      ? `${fromLocation.pathname}${fromLocation.search || ''}`
      : '/';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    document.title = 'Create Account | AP Furniture';
  }, []);

  useEffect(() => {
    if (isAuthenticated && !isSubmittingRef.current) {
      navigate(redirectTarget, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTarget]);

  const validate = () => {
    const nextErrors = {};
    if (!fullName.trim()) {
      nextErrors.fullName = 'Full name is required';
    }

    if (!email.trim()) {
      nextErrors.email = 'Email address is required';
    } else if (!EMAIL_PATTERN.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address';
    }

    if (!password) {
      nextErrors.password = 'Password is required';
    } else if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters';
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your password';
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match';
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
      const result = await register(fullName, email, password);
      const user = result?.user;
      if (result?.profileCreated === false) {
        addToast({
          title: 'Account Created — Profile Attention',
          message:
            'Your account is active, but saving your profile encountered an error. You can retry inside Account.',
          type: 'info',
        });
      } else {
        addToast({
          title: 'Account Created',
          message: `Welcome to AP Furniture, ${user?.displayName || 'Customer'}!`,
          type: 'info',
        });
      }
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        general: err.message || 'Could not create account. Please try again.',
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
              Join AP Furniture
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-primary mt-2">
              Create Account
            </h1>
            <p className="text-sm text-brandText-muted mt-2">
              {fromLocation?.pathname === '/checkout'
                ? 'Register quickly to complete your order and track deliveries.'
                : 'Create your customer account to check out and track orders.'}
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

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {/* Full Name */}
            <div>
              <label
                htmlFor="register-fullName"
                className="block text-xs font-bold uppercase tracking-wider text-brandText mb-1.5"
              >
                Full Name <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="register-fullName"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (errors.fullName) setErrors((p) => ({ ...p, fullName: undefined }));
                  }}
                  placeholder="Aarav Sharma"
                  className={`w-full pl-10 pr-4 py-3 rounded-2xl border bg-[#FAF9F6] text-sm text-brandText placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                    errors.fullName
                      ? 'border-red-400 focus:border-red-500'
                      : 'border-gray-200 focus:border-primary'
                  }`}
                />
              </div>
              {errors.fullName && (
                <p className="text-xs text-red-600 mt-1.5">{errors.fullName}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="register-email"
                className="block text-xs font-bold uppercase tracking-wider text-brandText mb-1.5"
              >
                Email Address <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="register-email"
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
              <label
                htmlFor="register-password"
                className="block text-xs font-bold uppercase tracking-wider text-brandText mb-1.5"
              >
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="register-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
                  }}
                  placeholder="Minimum 6 characters"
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

            {/* Confirm Password */}
            <div>
              <label
                htmlFor="register-confirmPassword"
                className="block text-xs font-bold uppercase tracking-wider text-brandText mb-1.5"
              >
                Confirm Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="register-confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errors.confirmPassword) {
                      setErrors((p) => ({ ...p, confirmPassword: undefined }));
                    }
                  }}
                  placeholder="Re-enter your password"
                  className={`w-full pl-10 pr-11 py-3 rounded-2xl border bg-[#FAF9F6] text-sm text-brandText placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                    errors.confirmPassword
                      ? 'border-red-400 focus:border-red-500'
                      : 'border-gray-200 focus:border-primary'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-brandText rounded-lg"
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="text-xs text-red-600 mt-1.5">{errors.confirmPassword}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full btn-primary py-3.5 mt-2 flex items-center justify-center gap-2 text-sm font-semibold shadow-soft disabled:opacity-50"
            >
              <span>{isSubmitting ? 'Creating Account...' : 'Create Account'}</span>
              {!isSubmitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          {/* Footer Links */}
          <div className="mt-6 pt-6 border-t border-gray-100 text-center space-y-3">
            <p className="text-xs sm:text-sm text-brandText-muted">
              Already have an account?{' '}
              <Link
                to="/login"
                state={location.state}
                className="font-bold text-primary hover:text-accent transition-colors"
              >
                Sign in
              </Link>
            </p>
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-brandText-muted">
              <ShieldCheck className="w-3.5 h-3.5 text-primary" />
              <span>Secured by Firebase Authentication</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, LogIn, ShieldCheck } from 'lucide-react';
import authHealthcarePhoto from '../assets/auth-healthcare.jpg';
import BrandLogo from '../components/BrandLogo';
import { Button, ErrorMessage, Input, LoadingSpinner } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import {
  getDashboardPathForRole,
  getSafeRedirectPath,
} from '../utils/auth';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

export default function LoginPage() {
  const { login, authError, clearAuthError } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      clearAuthError();
    };
  }, [clearAuthError]);

  const validateForm = () => {
    const errors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setSubmitError('');
    clearAuthError();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const authenticatedUser = await login({
        email: email.trim().toLowerCase(),
        password,
      });

      const roleDashboard = getDashboardPathForRole(authenticatedUser.role);
      const requestedFrom = getSafeRedirectPath(location.state?.from, roleDashboard);
      const isDifferentRoleDashboard =
        requestedFrom.endsWith('/dashboard') && requestedFrom !== roleDashboard;

      navigate(isDifferentRoleDashboard ? roleDashboard : requestedFrom, {
        replace: true,
      });
    } catch (error) {
      setSubmitError(error.message || 'Unable to sign in. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayedError = submitError || authError;

  return (
    <div className="mx-auto max-w-5xl py-4 sm:py-8">
      <div className="grid overflow-hidden rounded-3xl border border-gray-200/90 bg-white shadow-sm lg:grid-cols-12">
        {/* Editorial Photo Side Panel (Desktop) */}
        <div className="relative hidden bg-[#202B35] lg:col-span-5 lg:flex lg:flex-col lg:justify-between">
          <img
            src={authHealthcarePhoto}
            alt="Healthcare staff coordinator greeting a voluntary donor at a sunlit clinic reception"
            className="absolute inset-0 h-full w-full object-cover object-top"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#202B35]/90 via-[#202B35]/35 to-[#202B35]/20" />

          <div className="relative z-10 p-7">
            <div className="inline-block rounded-2xl bg-white/95 px-3.5 py-2 shadow-xs backdrop-blur-xs">
              <BrandLogo to="/" size="sm" />
            </div>
          </div>

          <div className="relative z-10 space-y-3 p-7 text-white">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Role-Protected Workspaces
            </div>
            <p className="text-lg font-bold leading-snug">
              Coordinating urgent needs with clarity and consent.
            </p>
            <p className="text-xs leading-relaxed text-white/85">
              Sign in as a patient, donor, organisation, or administrator to access your role-specific tools.
            </p>
          </div>
        </div>

        {/* Sign-In Form */}
        <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-7">
          <div className="mx-auto w-full max-w-md space-y-6">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF5F3] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#A6192E]">
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                Account Sign In
              </span>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#202B35] sm:text-3xl">
                Welcome back to JeevanSetu
              </h1>
              <p className="text-sm leading-relaxed text-gray-600">
                Enter your registered email and password to open your coordination dashboard.
              </p>
            </div>

            <ErrorMessage
              title="Sign in failed"
              message={displayedError}
            />

            <form className="space-y-4" onSubmit={handleSubmit} noValidate>
              <Input
                label="Email Address"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: '' }));
                  }
                }}
                error={fieldErrors.email}
                disabled={isSubmitting}
                required
              />

              <div className="space-y-1.5">
                <div className="relative">
                  <Input
                    label="Password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({ ...prev, password: '' }));
                      }
                    }}
                    error={fieldErrors.password}
                    disabled={isSubmitting}
                    className="pr-11"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    disabled={isSubmitting}
                    className="absolute right-2.5 top-[34px] rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-[#202B35] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                className="mt-2 w-full"
                size="lg"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <LoadingSpinner size="sm" label="Signing in..." className="text-white [&>svg]:text-white" />
                ) : (
                  'Sign In'
                )}
              </Button>
            </form>

            <div className="flex items-center gap-2 rounded-xl border border-gray-200/80 bg-[#FAFAF7] px-3.5 py-2.5 text-xs text-gray-600">
              <Lock className="h-3.5 w-3.5 shrink-0 text-[#A6192E]" aria-hidden="true" />
              <span>Your session role is verified directly by the server.</span>
            </div>

            <p className="border-t border-gray-100 pt-4 text-center text-sm text-gray-600">
              Do not have an account yet?{' '}
              <Link
                to="/register"
                className="font-semibold text-[#A6192E] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E]"
              >
                Register here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

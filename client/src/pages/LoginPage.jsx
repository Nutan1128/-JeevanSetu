import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { Button, Card, ErrorMessage, Input, LoadingSpinner } from '../components/ui';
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
    <div className="mx-auto max-w-md py-4 sm:py-8">
      <Card className="space-y-6">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#B91C1C]">
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            Account Sign In
          </span>
          <h1 className="text-2xl font-bold text-[#1F2937]">
            Welcome back to JeevanSetu
          </h1>
          <p className="text-sm text-gray-600">
            Sign in with your registered email and password to access your coordination workspace.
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
                className="absolute right-2.5 top-[34px] rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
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
            className="w-full"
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

        <p className="text-center text-sm text-gray-600">
          Do not have an account yet?{' '}
          <Link
            to="/register"
            className="font-semibold text-[#B91C1C] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
          >
            Register here
          </Link>
        </p>
      </Card>
    </div>
  );
}

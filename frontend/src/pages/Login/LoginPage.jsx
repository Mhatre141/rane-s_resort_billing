import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import Button from '../../components/common/Button';
import InputField from '../../components/common/InputField';
import authService from '../../services/authService';

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (authService.isAuthenticated()) {
      navigate('/dashboard', { replace: true });
    }
  }, [navigate]);

  const handleValidate = () => {
    const newErrors = {};
    if (!identifier.trim()) {
      newErrors.identifier = 'Username or email address is required';
    }
    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError(null);
    if (!handleValidate()) return;

    setIsLoading(true);
    try {
      const result = await authService.login(identifier, password);
      if (result.success) {
        navigate('/dashboard');
      } else {
        setApiError(result.error || 'Authentication failed. Please verify your credentials.');
      }
    } catch (err) {
      setApiError('An unexpected error occurred during authentication.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-sand-100/70 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans relative overflow-hidden">
      {/* Decorative Beachside Background Accents */}
      <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-seafoam-100/40 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-sand-300/40 blur-3xl pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center relative z-10">
        <div className="inline-flex justify-center mb-4">
          <BrandLogo size="lg" showSubtitle={true} />
        </div>
        <p className="text-xs uppercase tracking-widest text-driftwood-500 font-semibold mt-1">
          Single-Admin Room Billing & Invoicing System
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="bg-white py-8 px-6 sm:px-10 shadow-lg rounded-2xl border border-warmgrey-200">
          <div className="mb-6 pb-4 border-b border-warmgrey-200 text-left">
            <h2 className="font-resort font-bold text-xl text-ocean-900">
              Admin Sign In
            </h2>
            <p className="text-xs text-muted-500 mt-1">
              Enter your credentials to access the resort billing management console.
            </p>
          </div>

          {apiError && (
            <div className="mb-5 p-3 rounded-xl bg-restrainedred-50 border border-restrainedred-100 text-xs text-restrainedred-700 flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-restrainedred-500 flex-shrink-0 mt-0.5" />
              <span>{apiError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* Username or Email */}
            <InputField
              label="Username or Admin Email"
              id="identifier"
              type="text"
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                if (errors.identifier) setErrors({ ...errors, identifier: null });
                if (apiError) setApiError(null);
              }}
              placeholder="admin@ranesresort.com"
              icon={Mail}
              error={errors.identifier}
              required
            />

            {/* Password with Show/Hide toggle */}
            <div className="relative">
              <InputField
                label="Password"
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors({ ...errors, password: null });
                  if (apiError) setApiError(null);
                }}
                placeholder="••••••••"
                icon={Lock}
                error={errors.password}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-[34px] text-muted-400 hover:text-charcoal-700 focus:outline-none"
                tabIndex={-1}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={isLoading}
                className="w-full shadow-sm"
                icon={ArrowRight}
                iconPosition="right"
              >
                Sign In to Console
              </Button>
            </div>
          </form>

          <div className="mt-6 pt-4 border-t border-warmgrey-200 text-center">
            <div className="inline-flex items-center space-x-1.5 text-xs text-muted-500">
              <ShieldCheck className="w-3.5 h-3.5 text-driftwood-500" />
              <span>JWT Authentication Active • Single Owner Portal</span>
            </div>
          </div>
        </div>

        {/* Development preview bypass */}
        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="text-xs font-medium text-ocean-700 hover:text-ocean-900 underline underline-offset-2"
          >
            Direct Preview: Open Billing Dashboard →
          </button>
        </div>
      </div>
    </div>
  );
}

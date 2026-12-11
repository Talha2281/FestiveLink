import React, { useEffect, useState } from 'react';
import { ArrowLeft, Lock } from 'lucide-react';
import {
  getServerConfig,
  loginAdmin,
  setupFirstAdmin,
  type ServerConfig,
} from '../services/apiClient';
import { adminLoginSchema } from '../utils/validation';
import { useAuth } from '../hooks/useAuth';

interface AdminLoginPageProps {
  onNavigate: (path: string) => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({ onNavigate }) => {
  const { setSession } = useAuth();
  const [config, setConfig] = useState<ServerConfig | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(true);

  const [fullName, setFullName] = useState('Talha');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Ensure private admin route is not indexed by search engines
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  useEffect(() => {
    getServerConfig()
      .then(setConfig)
      .catch(() => setConfig({ mode: 'local', hasAdmin: true, passcodeOverrideActive: false }))
      .finally(() => setLoadingConfig(false));
  }, []);

  const isFirstRunSetup = Boolean(
    config && !config.hasAdmin && !config.passcodeOverrideActive && config.mode === 'local'
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = adminLoginSchema.safeParse({
      email,
      password,
      fullName: isFirstRunSetup ? fullName : undefined,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please check your credentials.');
      return;
    }

    setSubmitting(true);
    try {
      const res = isFirstRunSetup
        ? await setupFirstAdmin({
            email: parsed.data.email,
            password: parsed.data.password,
            fullName: parsed.data.fullName,
          })
        : await loginAdmin({
            email: parsed.data.email,
            password: parsed.data.password,
          });

      setSession(res.user, res.token);
      onNavigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-12 text-slate-900">
      <div className="mx-auto w-full max-w-md">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to FestiveLink</span>
        </button>

        <div className="rounded-xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0F241B] text-[#E8C56E]">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-semibold text-slate-900">
                {isFirstRunSetup ? 'Owner Workspace Setup' : 'Private Owner Sign In'}
              </h1>
              <p className="text-xs text-slate-500">
                Authorized platform owner access only
              </p>
            </div>
          </div>

          {loadingConfig ? (
            <div className="mt-8 space-y-3">
              <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
              <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {isFirstRunSetup && (
                <div>
                  <label htmlFor="admin-name" className="block text-xs font-semibold text-slate-700">
                    Owner Name
                  </label>
                  <input
                    id="admin-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Talha"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0F241B] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="admin-email" className="block text-xs font-semibold text-slate-700">
                  Owner Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter authorized owner email"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0F241B] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete={isFirstRunSetup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0F241B] focus:outline-none"
                />
              </div>

              {config?.passcodeOverrideActive && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  Server passcode override is active. Sign in with your authorized owner email and
                  ADMIN_PASSCODE.
                </p>
              )}

              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#0F241B] px-4 py-2.5 text-sm font-semibold text-[#F7F4EC] transition-colors hover:bg-[#193A2C] disabled:opacity-60"
              >
                {submitting
                  ? 'Verifying...'
                  : isFirstRunSetup
                  ? 'Claim Owner Workspace'
                  : 'Sign In to Workspace'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Eye, EyeOff, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthPage() {
  const { login, register, loginDemo } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Project Manager');
  const [workspaceName, setWorkspaceName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (mode === 'signup' && name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
        setSuccess('Signed in. Loading workspace...');
      } else {
        await register({
          name: name.trim(),
          email: email.trim(),
          password,
          role,
          workspaceName: workspaceName.trim() || undefined,
        });
        setSuccess('Account created. Setting up your workspace...');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    setError('');
    setDemoLoading(true);
    try {
      await loginDemo();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start demo session.');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F7F8FA]">
      {/* Left Brand & Architecture Panel */}
      <div className="hidden lg:flex lg:col-span-5 bg-[#171923] text-white p-12 flex-col justify-between">
        <div>
          <div className="flex items-center gap-3">
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <rect width="24" height="24" rx="6" fill="#635BDB" />
              <rect x="5" y="6" width="4" height="12" rx="1.5" fill="white" />
              <rect x="10.5" y="6" width="4" height="8" rx="1.5" fill="#C7C3FF" />
              <rect x="16" y="6" width="3.5" height="10" rx="1.5" fill="white" fillOpacity="0.85" />
            </svg>
            <span className="font-[var(--font-heading)] font-bold tracking-[0.06em] text-base">
              FLOWBOARD
            </span>
          </div>

          <h1 className="mt-14 text-3xl font-bold leading-tight text-white max-w-md [text-wrap:balance]">
            Structured sprint planning and issue tracking for product teams.
          </h1>
          <p className="mt-4 text-sm text-white/65 leading-relaxed max-w-md">
            Coordinate projects, manage interactive Kanban boards, track team workload, and monitor delivery timelines in one unified workspace.
          </p>
        </div>

        <div className="space-y-3 border-t border-white/10 pt-8 text-xs text-white/75">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#8B83EA] shrink-0" />
            <span>Interactive drag-and-drop Kanban columns with instant persistence</span>
          </div>
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#8B83EA] shrink-0" />
            <span>Live Chart.js sprint completion and priority analytics</span>
          </div>
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#8B83EA] shrink-0" />
            <span>Monthly deadline calendar and team workload tracking</span>
          </div>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-white border border-[#E8EAF0] rounded-xl p-7 sm:p-9">
          <div className="lg:hidden flex items-center gap-2.5 mb-6">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect width="24" height="24" rx="6" fill="#635BDB" />
              <rect x="5" y="6" width="4" height="12" rx="1.5" fill="white" />
              <rect x="10.5" y="6" width="4" height="8" rx="1.5" fill="#C7C3FF" />
              <rect x="16" y="6" width="3.5" height="10" rx="1.5" fill="white" fillOpacity="0.85" />
            </svg>
            <span className="font-[var(--font-heading)] font-bold tracking-[0.06em] text-sm text-[#20212B]">
              FLOWBOARD
            </span>
          </div>

          <div className="flex items-center justify-between border-b border-[#E8EAF0] pb-4 mb-6">
            <div>
              <h2 className="text-xl font-bold text-[#20212B]">
                {mode === 'login' ? 'Sign in to Flowboard' : 'Create your workspace'}
              </h2>
              <p className="text-xs text-[#777D8C] mt-1">
                {mode === 'login'
                  ? 'Enter your credentials to access your projects.'
                  : 'Set up your account and starter workspace in seconds.'}
              </p>
            </div>
          </div>

          {/* Segmented Mode Switch */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#F7F8FA] border border-[#E8EAF0] rounded-lg mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                mode === 'login'
                  ? 'bg-white text-[#20212B] shadow-xs'
                  : 'text-[#777D8C] hover:text-[#20212B]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                mode === 'signup'
                  ? 'bg-white text-[#20212B] shadow-xs'
                  : 'text-[#777D8C] hover:text-[#20212B]'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}
          {success && (
            <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#20212B] mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Maya Lin"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] focus:border-[#635BDB] focus:outline-none"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#20212B] mb-1.5">
                      Workspace Name
                    </label>
                    <input
                      type="text"
                      value={workspaceName}
                      onChange={(e) => setWorkspaceName(e.target.value)}
                      placeholder="Acme Engineering"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] focus:border-[#635BDB] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#20212B] mb-1.5">
                      Role
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] focus:border-[#635BDB] focus:outline-none"
                    >
                      <option value="Admin">Admin</option>
                      <option value="Project Manager">Project Manager</option>
                      <option value="Developer">Developer</option>
                      <option value="Designer">Designer</option>
                      <option value="QA Engineer">QA Engineer</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#20212B] mb-1.5">
                Work Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] focus:border-[#635BDB] focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#20212B] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-white border border-[#E8EAF0] rounded-lg text-[#20212B] focus:border-[#635BDB] focus:outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#777D8C] hover:text-[#20212B]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#635BDB] hover:bg-[#524BC7] rounded-lg transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span>
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign In'
                    : 'Create Account'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#E8EAF0]">
            <button
              type="button"
              onClick={handleDemo}
              disabled={demoLoading}
              className="w-full py-2.5 px-4 text-xs font-semibold text-[#20212B] bg-[#F7F8FA] hover:bg-[#EEF0F6] border border-[#E8EAF0] rounded-lg transition-colors disabled:opacity-60"
            >
              {demoLoading
                ? 'Loading Demo Workspace...'
                : 'Explore Interactive Demo Workspace'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

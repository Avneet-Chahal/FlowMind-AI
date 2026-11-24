import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, AlertCircle, Layers, Cpu, ShieldCheck } from 'lucide-react';
import type { AxiosError } from 'axios';
import { useAuthStore } from '@/store/authStore';

interface ApiErrorResponse {
  message?: string;
  errors?: Record<string, string>;
}

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, isLoading } = useAuthStore();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  function validate(): boolean {
    const nextErrors: Record<string, string> = {};
    if (!form.email.trim()) {
      nextErrors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      nextErrors.email = 'Enter a valid email address';
    }
    if (!form.password) {
      nextErrors.password = 'Password is required';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setServerError('');
    if (!validate()) return;

    try {
      await login(
        { email: form.email.trim(), password: form.password },
        rememberMe,
      );
      navigate('/dashboard', { replace: true });
    } catch (error) {
      const axiosError = error as AxiosError<ApiErrorResponse>;
      const fieldErrors = axiosError.response?.data?.errors;
      if (fieldErrors) {
        setErrors(fieldErrors);
      }
      setServerError(
        axiosError.response?.data?.message ||
        'Sign in failed. Please check your credentials and try again.',
      );
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#080D1A] flex items-center justify-center p-4 sm:p-6 lg:p-7 font-sans antialiased box-border">
      {/* 
        Main Split-Screen Container:
        - Two balanced columns (50% showcase / 50% authentication) on lg+
        - Width: max-w-[1220px] w-full
        - Min height: 680px, max height: 740px on desktop
        - Clean rounded border radius with dark border
      */}
      <div className="w-full max-w-[1220px] min-h-[640px] lg:h-[720px] rounded-2xl overflow-hidden border border-[#1E293B] bg-[#0A101D] shadow-[0_20px_60px_rgba(0,0,0,0.65)] grid grid-cols-1 lg:grid-cols-2">
        
        {/* ============================================================== */}
        {/* LEFT SHOWCASE PANEL (Midnight Navy, Top Logo, Hero, 3D Art, Badges) */}
        {/* ============================================================== */}
        <div className="relative bg-gradient-to-b from-[#0C1322] via-[#09101E] to-[#060A14] p-8 sm:p-10 lg:p-11 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#1B273F] min-w-0">
          
          {/* Top Logo */}
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-[#EA580C] to-[#FB923C] flex items-center justify-center text-white shadow-[0_4px_14px_rgba(249,115,22,0.35)] shrink-0">
              <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 stroke-white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
              </svg>
            </div>
            <span className="text-xl font-bold tracking-tight text-white">
              FlowMind <span className="text-[#F97316]">AI</span>
            </span>
          </div>

          {/* Center Showcase Section: Text + 3D Isometric Artwork */}
          <div className="my-auto py-6 lg:py-2">
            <h1 className="text-3xl sm:text-4xl xl:text-[42px] font-extrabold text-white tracking-tight leading-[1.12]">
              Automate.<br />
              Orchestrate.<br />
              <span className="text-[#F97316]">Innovate.</span>
            </h1>
            <p className="mt-3 text-sm text-[#94A3B8] leading-relaxed max-w-sm">
              Build intelligent workflows, deploy AI agents and scale automation with FlowMind AI.
            </p>

            {/* Isometric 3D Layered Artwork (Reference Panel 1) */}
            <div className="mt-7 w-full h-[180px] flex items-center justify-center">
              <div className="relative w-64 h-36 flex items-center justify-center">
                {/* Base Layer */}
                <div 
                  className="absolute w-52 h-26 rounded-2xl bg-gradient-to-br from-[#1E293B]/70 to-[#0F172A]/90 border border-[#334155]/60 shadow-2xl opacity-75"
                  style={{
                    transform: 'perspective(500px) rotateX(24deg) rotateY(-8deg) rotateZ(-16deg) translateY(22px)',
                  }}
                />
                
                {/* Neon Middle Layer */}
                <div 
                  className="absolute w-48 h-24 rounded-2xl bg-gradient-to-br from-[#1E293B] via-[#0F172A] to-[#0A0F1D] border border-[#F97316]/60 shadow-[0_0_30px_rgba(249,115,22,0.32)] p-3 flex flex-col justify-between"
                  style={{
                    transform: 'perspective(500px) rotateX(24deg) rotateY(-8deg) rotateZ(-16deg) translateY(6px)',
                  }}
                >
                  <div className="flex items-center justify-between text-[10px] text-[#F97316] font-mono">
                    <span className="font-semibold tracking-wider">FLOW ENGINE // 01</span>
                    <span className="h-1.5 w-1.5 rounded-full bg-[#F97316] animate-ping" />
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-16 bg-[#F97316]/20 rounded-full overflow-hidden">
                      <div className="h-full w-3/4 bg-[#F97316] rounded-full" />
                    </div>
                    <span className="text-[9px] font-mono font-medium text-[#FDBA74]">SYNCED</span>
                  </div>
                </div>

                {/* Floating Top Core Chip */}
                <div 
                  className="absolute w-20 h-14 rounded-xl bg-gradient-to-tr from-[#EA580C] to-[#FB923C] border border-white/40 shadow-[0_10px_28px_rgba(234,88,12,0.5)] flex items-center justify-center"
                  style={{
                    transform: 'perspective(500px) rotateX(24deg) rotateY(-8deg) rotateZ(-16deg) translateY(-16px)',
                  }}
                >
                  <span className="text-white font-mono font-bold text-xl drop-shadow">⚡</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Feature Badges */}
          <div className="pt-4 border-t border-[#1E293B] flex flex-wrap items-center gap-4 text-xs text-[#94A3B8]">
            <div className="flex items-center gap-2">
              <Layers size={14} className="text-[#F97316] shrink-0" />
              <span className="font-medium text-[#CBD5E1]">Smart Workflows</span>
            </div>
            <div className="flex items-center gap-2">
              <Cpu size={14} className="text-[#38BDF8] shrink-0" />
              <span className="font-medium text-[#CBD5E1]">AI Agents</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck size={14} className="text-[#10B981] shrink-0" />
              <span className="font-medium text-[#CBD5E1]">Enterprise Ready</span>
            </div>
          </div>

        </div>

        {/* ============================================================== */}
        {/* RIGHT AUTHENTICATION PANEL (Warm Cream, Vertically & Horizontally Centered) */}
        {/* ============================================================== */}
        <div className="bg-[#FAF8F5] p-6 sm:p-10 lg:p-12 flex items-center justify-center min-w-0">
          <div className="w-full max-w-[420px] space-y-6">
            
            {/* Header Titles */}
            <div className="space-y-1">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight">
                Welcome Back
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B]">
                Sign in to continue to FlowMind AI
              </p>
            </div>

            {/* Server Error Alert */}
            {serverError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-[#EF4444]/25 bg-[#EF4444]/10 p-3 text-xs text-[#DC2626]"
              >
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <p className="leading-snug font-medium">{serverError}</p>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              
              {/* Work Email Group: Label ABOVE Input */}
              <div className="space-y-1.5">
                <label 
                  htmlFor="login-email" 
                  className="block text-xs font-semibold uppercase tracking-wider text-[#475569] select-none"
                >
                  Work Email
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]">
                    <Mail size={16} />
                  </span>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    autoFocus
                    placeholder="name@company.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className={`w-full h-12 rounded-xl border bg-white pl-10 pr-4 text-sm text-[#0F172A] placeholder-[#94A3B8] outline-none transition-all duration-150 box-border ${
                      errors.email
                        ? 'border-[#EF4444] focus:border-[#EF4444] focus:ring-2 focus:ring-[#EF4444]/15'
                        : 'border-[#E2E8F0] hover:border-[#CBD5E1] focus:border-[#F97316] focus:ring-2 focus:ring-[#F97316]/15'
                    }`}
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-xs text-[#EF4444] font-medium">{errors.email}</p>
                )}
              </div>

              {/* Password Group: Label ABOVE Input */}
              <div className="space-y-1.5">
                <label 
                  htmlFor="login-password" 
                  className="block text-xs font-semibold uppercase tracking-wider text-[#475569] select-none"
                >
                  Password
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]">
                    <Lock size={16} />
                  </span>
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className={`w-full h-12 rounded-xl border bg-white pl-10 pr-11 text-sm text-[#0F172A] placeholder-[#94A3B8] outline-none transition-all duration-150 box-border ${
                      errors.password
                        ? 'border-[#EF4444] focus:border-[#EF4444] focus:ring-2 focus:ring-[#EF4444]/15'
                        : 'border-[#E2E8F0] hover:border-[#CBD5E1] focus:border-[#F97316] focus:ring-2 focus:ring-[#F97316]/15'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex={-1}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#475569] transition-colors p-1"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs text-[#EF4444] font-medium">{errors.password}</p>
                )}
              </div>

              {/* Remember me & Forgot password in one flex row */}
              <div className="flex items-center justify-between text-xs pt-0.5">
                <label className="flex items-center gap-2 text-[#64748B] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-[#CBD5E1] text-[#F97316] focus:ring-[#F97316]/20 cursor-pointer accent-[#F97316]"
                  />
                  <span>Remember me</span>
                </label>
                <a
                  href="#forgot-password"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/login');
                  }}
                  className="text-xs font-semibold text-[#F97316] hover:text-[#EA580C] transition-colors"
                >
                  Forgot password?
                </a>
              </div>

              {/* Sign In Button: Full width, ~48px height */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-12 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white text-sm font-semibold tracking-wide shadow-[0_4px_14px_rgba(249,115,22,0.3)] hover:shadow-[0_6px_20px_rgba(249,115,22,0.4)] transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <span className="inline-block h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  ) : null}
                  <span>Sign In</span>
                </button>
              </div>
            </form>

            {/* Divider */}
            <div className="relative my-3 flex items-center justify-center">
              <div className="w-full border-t border-[#E2E8F0]" />
              <span className="absolute bg-[#FAF8F5] px-3 text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                or
              </span>
            </div>

            {/* Google Authentication Button */}
            <button
              type="button"
              className="w-full h-11 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#334155] px-4 text-xs font-semibold tracking-normal transition-colors flex items-center justify-center gap-2.5 shadow-2xs cursor-pointer box-border"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            {/* Registration Link */}
            <div className="pt-1 text-center text-xs text-[#64748B]">
              <span>Don't have an account? </span>
              <Link
                to="/register"
                className="font-semibold text-[#F97316] hover:text-[#EA580C] transition-colors"
              >
                Create one
              </Link>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}

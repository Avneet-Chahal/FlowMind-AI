import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Eye, EyeOff, AlertCircle, Check, Layers, Cpu, ShieldCheck } from 'lucide-react';
import type { AxiosError } from 'axios';
import { useAuthStore } from '@/store/authStore';

interface ApiErrorResponse {
  message?: string;
  errors?: Record<string, string>;
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register, isLoading } = useAuthStore();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');

  const passwordChecks = [
    { label: '8+ characters', met: form.password.length >= 8 },
    { label: '1 uppercase letter', met: /[A-Z]/.test(form.password) },
    { label: '1 number', met: /\d/.test(form.password) },
  ];

  function validate(): boolean {
    const nextErrors: Record<string, string> = {};
    if (!form.name.trim()) {
      nextErrors.name = 'Full name is required';
    } else if (form.name.trim().length < 2) {
      nextErrors.name = 'Name must be at least 2 characters';
    }
    if (!form.email.trim()) {
      nextErrors.email = 'Work email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      nextErrors.email = 'Enter a valid email address';
    }
    if (!form.password) {
      nextErrors.password = 'Password is required';
    } else if (form.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters';
    }
    if (!form.confirmPassword) {
      nextErrors.confirmPassword = 'Confirm your password';
    } else if (form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setServerError('');
    if (!validate()) return;

    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate('/dashboard', { replace: true });
    } catch (error) {
      const axiosError = error as AxiosError<ApiErrorResponse>;
      const fieldErrors = axiosError.response?.data?.errors;
      if (fieldErrors) {
        setErrors(fieldErrors);
      }
      setServerError(
        axiosError.response?.data?.message ||
        'Registration failed. Please check your details and try again.',
      );
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#080D1A] flex items-center justify-center p-3 sm:p-6 lg:p-10 font-sans antialiased selection:bg-[#F97316]/20 selection:text-white">
      {/* Outer Shell Container matching panel 2 */}
      <div className="w-full max-w-[1240px] min-h-[680px] lg:h-[760px] rounded-3xl overflow-hidden border border-[#1E293B]/80 bg-[#0B1120] shadow-[0_25px_70px_rgba(0,0,0,0.55)] grid grid-cols-1 lg:grid-cols-12">
        
        {/* ============================================================== */}
        {/* LEFT COLUMN: Dark Navy Branded Showcase with Cube Workflow Artwork */}
        {/* ============================================================== */}
        <div className="relative lg:col-span-6 xl:col-span-6 bg-gradient-to-b from-[#0B1222] via-[#080E1C] to-[#050914] p-8 sm:p-10 lg:p-12 flex flex-col justify-between overflow-hidden border-b lg:border-b-0 lg:border-r border-[#1B273F]">
          {/* Subtle background ambient mesh */}
          <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
            <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] bg-[#F97316]/10 rounded-full blur-[100px]" />
            <div className="absolute -bottom-10 left-10 w-[300px] h-[300px] bg-[#3B82F6]/10 rounded-full blur-[120px]" />
            <div 
              className="absolute inset-0 opacity-[0.035]"
              style={{
                backgroundImage: 'radial-gradient(rgba(255,255,255,0.7) 1px, transparent 1px)',
                backgroundSize: '24px 24px',
              }}
            />
          </div>

          {/* Top Brand Logo */}
          <div className="relative z-10 flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-[#EA580C] to-[#FB923C] flex items-center justify-center text-white font-bold text-sm shadow-[0_4px_16px_rgba(249,115,22,0.35)]">
              <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 stroke-white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
              </svg>
            </div>
            <span className="text-xl font-bold tracking-tight text-white font-sans">
              FlowMind <span className="text-[#F97316]">AI</span>
            </span>
          </div>

          {/* Headline & Concise Messaging (Reference Panel 2) */}
          <div className="relative z-10 my-auto py-8 lg:py-0 max-w-md">
            <h1 className="text-3xl sm:text-4xl xl:text-[42px] font-extrabold text-white tracking-tight leading-[1.12]">
              Start your journey
            </h1>
            <p className="mt-3 text-xs sm:text-sm text-[#94A3B8] leading-relaxed max-w-sm">
              Create an account to unlock the power of AI workflows.
            </p>

            {/* Isometric 3D Cube / AI Core Workflow Artwork (Ref panel 2) */}
            <div className="mt-8 relative w-full h-[210px] flex items-center justify-center">
              <div className="relative w-64 h-44 flex items-center justify-center">
                {/* Outer Base Grid Plate */}
                <div className="absolute w-56 h-32 rounded-3xl bg-gradient-to-br from-[#1E293B]/70 to-[#0F172A]/90 border border-[#334155]/60 shadow-2xl transform -rotate-x-[25deg] rotate-y-[-10deg] rotate-z-[-20deg] translate-y-8 opacity-75" />
                
                {/* Glowing Concentric Ring */}
                <div className="absolute w-44 h-24 rounded-full border border-[#F97316]/40 shadow-[0_0_40px_rgba(249,115,22,0.35)] transform -rotate-x-[25deg] rotate-y-[-10deg] rotate-z-[-20deg] translate-y-4" />

                {/* 3D Isometric AI Processing Cube */}
                <div className="absolute w-24 h-24 rounded-2xl bg-gradient-to-br from-[#1E293B] via-[#0F172A] to-[#0A0F1D] border border-[#F97316] shadow-[0_16px_40px_rgba(249,115,22,0.45)] transform -rotate-x-[25deg] rotate-y-[-10deg] rotate-z-[-20deg] -translate-y-2 flex flex-col items-center justify-center p-3">
                  {/* Glowing inner monogram / flow core */}
                  <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-[#EA580C] to-[#FB923C] flex items-center justify-center text-white font-mono font-bold text-lg shadow-inner">
                    C
                  </div>
                  <div className="mt-1 flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] animate-ping" />
                    <span className="text-[8px] font-mono font-semibold text-[#FDBA74] tracking-wider">FLOW·READY</span>
                  </div>
                </div>

                {/* Floating Node Chips Orbiting */}
                <div className="absolute -top-1 -right-2 px-2 py-0.5 rounded-md bg-[#1E293B]/90 border border-[#38BDF8]/40 text-[#38BDF8] text-[9px] font-mono shadow-md transform -rotate-x-[25deg] rotate-y-[-10deg] rotate-z-[-20deg]">
                  AGENT // RAG
                </div>
                <div className="absolute -bottom-2 -left-2 px-2 py-0.5 rounded-md bg-[#1E293B]/90 border border-[#10B981]/40 text-[#10B981] text-[9px] font-mono shadow-md transform -rotate-x-[25deg] rotate-y-[-10deg] rotate-z-[-20deg]">
                  POSTGRES 16
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Feature Badges */}
          <div className="relative z-10 pt-4 border-t border-[#1E293B]/70 flex flex-wrap items-center gap-4 sm:gap-6 text-xs text-[#94A3B8]">
            <div className="flex items-center gap-2">
              <Layers size={14} className="text-[#F97316]" />
              <span className="font-medium text-[#CBD5E1]">Smart Workflows</span>
            </div>
            <div className="flex items-center gap-2">
              <Cpu size={14} className="text-[#38BDF8]" />
              <span className="font-medium text-[#CBD5E1]">AI Agents</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck size={14} className="text-[#10B981]" />
              <span className="font-medium text-[#CBD5E1]">Enterprise Ready</span>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* RIGHT COLUMN: Warm Cream Registration Form (Ref panel 2) */}
        {/* ============================================================== */}
        <div className="lg:col-span-6 xl:col-span-6 bg-[#FCFAF7] p-8 sm:p-12 lg:p-14 flex flex-col justify-center text-[#1E293B]">
          <div className="w-full max-w-sm mx-auto space-y-5">
            
            {/* Form Title & Subtitle */}
            <div className="space-y-1">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight">
                Create Account
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B]">
                Let's get you started!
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

            {/* Registration Form */}
            <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
              
              {/* Full Name Field */}
              <div>
                <label htmlFor="register-name" className="sr-only">
                  Full Name
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]">
                    <User size={16} />
                  </span>
                  <input
                    id="register-name"
                    type="text"
                    autoComplete="name"
                    autoFocus
                    placeholder="Full Name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className={`w-full rounded-xl border bg-white py-2.5 pl-10 pr-4 text-xs sm:text-sm text-[#0F172A] placeholder-[#94A3B8] outline-none transition-all duration-150 ${
                      errors.name
                        ? 'border-[#EF4444] focus:border-[#EF4444] focus:ring-2 focus:ring-[#EF4444]/15'
                        : 'border-[#E2E8F0] hover:border-[#CBD5E1] focus:border-[#F97316] focus:ring-2 focus:ring-[#F97316]/15'
                    }`}
                  />
                </div>
                {errors.name && (
                  <p className="mt-1 text-xs text-[#EF4444] font-medium">{errors.name}</p>
                )}
              </div>

              {/* Work Email Field */}
              <div>
                <label htmlFor="register-email" className="sr-only">
                  Work Email
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]">
                    <Mail size={16} />
                  </span>
                  <input
                    id="register-email"
                    type="email"
                    autoComplete="email"
                    placeholder="Work Email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className={`w-full rounded-xl border bg-white py-2.5 pl-10 pr-4 text-xs sm:text-sm text-[#0F172A] placeholder-[#94A3B8] outline-none transition-all duration-150 ${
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

              {/* Password Field with Eye Toggle */}
              <div>
                <label htmlFor="register-password" className="sr-only">
                  Password
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]">
                    <Lock size={16} />
                  </span>
                  <input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className={`w-full rounded-xl border bg-white py-2.5 pl-10 pr-11 text-xs sm:text-sm text-[#0F172A] placeholder-[#94A3B8] outline-none transition-all duration-150 ${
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

              {/* Confirm Password Field with Eye Toggle */}
              <div>
                <label htmlFor="register-confirm-password" className="sr-only">
                  Confirm Password
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]">
                    <Lock size={16} />
                  </span>
                  <input
                    id="register-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Confirm Password"
                    value={form.confirmPassword}
                    onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                    className={`w-full rounded-xl border bg-white py-2.5 pl-10 pr-11 text-xs sm:text-sm text-[#0F172A] placeholder-[#94A3B8] outline-none transition-all duration-150 ${
                      errors.confirmPassword
                        ? 'border-[#EF4444] focus:border-[#EF4444] focus:ring-2 focus:ring-[#EF4444]/15'
                        : 'border-[#E2E8F0] hover:border-[#CBD5E1] focus:border-[#F97316] focus:ring-2 focus:ring-[#F97316]/15'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    tabIndex={-1}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#475569] transition-colors p-1"
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs text-[#EF4444] font-medium">{errors.confirmPassword}</p>
                )}
              </div>

              {/* Password Requirements Checklist (Ref panel 2: 8+ characters, 1 uppercase letter, 1 number) */}
              <div className="space-y-1 text-xs pt-0.5">
                {passwordChecks.map((check) => (
                  <div
                    key={check.label}
                    className={`flex items-center gap-2 text-[11px] transition-colors ${
                      check.met ? 'text-[#10B981] font-medium' : 'text-[#94A3B8]'
                    }`}
                  >
                    <span
                      className={`h-3.5 w-3.5 rounded-full flex items-center justify-center text-[10px] ${
                        check.met
                          ? 'bg-[#10B981]/15 text-[#10B981]'
                          : 'border border-[#CBD5E1] text-transparent'
                      }`}
                    >
                      <Check size={9} strokeWidth={3} />
                    </span>
                    <span>{check.label}</span>
                  </div>
                ))}
              </div>

              {/* Orange Create Account Button (Reference panel 2) */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white py-3 text-sm font-semibold tracking-wide shadow-[0_4px_14px_rgba(249,115,22,0.3)] hover:shadow-[0_6px_20px_rgba(249,115,22,0.4)] transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <span className="inline-block h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  ) : null}
                  <span>Create Account</span>
                </button>
              </div>
            </form>

            {/* Divider "or" */}
            <div className="relative my-3 flex items-center justify-center">
              <div className="w-full border-t border-[#E2E8F0]" />
              <span className="absolute bg-[#FCFAF7] px-3 text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                or
              </span>
            </div>

            {/* Continue with Google button */}
            <button
              type="button"
              onClick={() => {
                // UI feedback
              }}
              className="w-full rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#334155] py-2.5 px-4 text-xs font-semibold tracking-normal transition-colors flex items-center justify-center gap-2.5 shadow-2xs cursor-pointer"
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

            {/* Bottom Sign-In Link */}
            <div className="pt-1 text-center text-xs text-[#64748B]">
              <span>Already have an account? </span>
              <Link
                to="/login"
                className="font-semibold text-[#F97316] hover:text-[#EA580C] transition-colors"
              >
                Sign In
              </Link>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}

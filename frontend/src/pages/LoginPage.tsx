import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  Play,
  LogIn,
  Zap,
  ShieldCheck,
  Rocket,
  FileText,
  Cpu,
  BarChart3,
} from 'lucide-react';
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
    <div className="relative min-h-screen w-full bg-[#080B11] text-white flex flex-col justify-between overflow-x-hidden selection:bg-[#F97316]/30 selection:text-white font-sans antialiased">
      {/* Background ambient lighting and dark organic waves matching reference */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {/* Top-left deep orange glow */}
        <div className="absolute -top-32 -left-32 w-[600px] h-[600px] bg-gradient-to-br from-[#F97316]/15 via-[#EA580C]/5 to-transparent rounded-full blur-[140px]" />
        {/* Center-left subtle glow */}
        <div className="absolute top-1/2 -left-20 -translate-y-1/2 w-[500px] h-[500px] bg-[#F97316]/8 rounded-full blur-[120px]" />
        {/* Bottom subtle orange wave glow */}
        <div className="absolute -bottom-24 left-1/4 w-[700px] h-[350px] bg-[#EA580C]/10 rounded-full blur-[150px]" />
        
        {/* Subtle grid pattern overlay */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.8) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />
      </div>

      {/* Top Header Bar */}
      <header className="relative z-20 w-full px-6 sm:px-12 lg:px-16 pt-8 pb-4 flex items-center justify-between">
        {/* FlowMind AI Brand Logo */}
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-[#EA580C] via-[#F97316] to-[#FB923C] flex items-center justify-center text-white shadow-[0_4px_18px_rgba(249,115,22,0.45)]">
            <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 stroke-white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
          </div>
          <span className="text-xl font-bold tracking-tight text-white font-sans">
            FlowMind <span className="text-[#F97316]">AI</span>
          </span>
        </div>

        {/* Top-Right Subtitle Slogan */}
        <div className="text-xs text-[#94A3B8] font-medium tracking-wide hidden sm:block">
          Build <span className="mx-1 text-[#64748B]">·</span> Automate <span className="mx-1 text-[#64748B]">·</span> Innovate
        </div>
      </header>

      {/* Main Hero & Split Layout */}
      <main className="relative z-10 w-full max-w-[1440px] mx-auto px-6 sm:px-12 lg:px-16 py-6 lg:py-10 flex-1 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          
          {/* ============================================================== */}
          {/* LEFT HERO & SHOWCASE SECTION (Columns 1-7) */}
          {/* ============================================================== */}
          <div className="lg:col-span-7 flex flex-col justify-center space-y-8">
            
            {/* Massive Heading & Slogan */}
            <div className="space-y-4 max-w-xl">
              <h1 className="text-4xl sm:text-5xl xl:text-6xl font-black text-white tracking-tight leading-[1.08]">
                Automate.<br />
                Orchestrate.<br />
                <span className="text-[#F97316]">Innovate.</span>
              </h1>
              <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed max-w-lg font-normal">
                Build intelligent workflows, deploy AI agents and scale automation with FlowMind AI.
              </p>
            </div>

            {/* CTA Button Row */}
            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white text-sm font-semibold tracking-wide shadow-[0_6px_20px_rgba(249,115,22,0.35)] transition-all duration-150 group"
              >
                <span>Get Started Free</span>
                <ArrowRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
              </Link>

              <button
                type="button"
                onClick={() => {
                  window.scrollTo({ top: 300, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-[#334155]/80 bg-[#0F172A]/60 hover:bg-[#1E293B] text-[#E2E8F0] text-sm font-semibold tracking-wide transition-colors"
              >
                <Play size={14} className="text-[#F97316] fill-[#F97316]" />
                <span>Explore Features</span>
              </button>
            </div>

            {/* 3D Isometric Workflow Artwork with Floating Nodes */}
            <div className="relative pt-4 pb-2 w-full max-w-lg">
              <div className="relative h-[220px] sm:h-[240px] flex items-center justify-center">
                
                {/* Left Floating Node: Ingest Data */}
                <div 
                  className="absolute left-2 sm:left-6 top-16 z-20 w-24 h-24 rounded-2xl bg-[#0F172A]/90 backdrop-blur-md border border-[#334155]/80 p-3 flex flex-col items-center justify-center text-center shadow-xl transition-transform hover:-translate-y-1"
                  style={{
                    transform: 'perspective(600px) rotateY(15deg) rotateX(10deg)',
                  }}
                >
                  <div className="h-8 w-8 rounded-lg bg-[#1E293B] flex items-center justify-center text-[#94A3B8] mb-1.5">
                    <FileText size={18} className="text-[#38BDF8]" />
                  </div>
                  <span className="text-[10px] font-semibold text-[#CBD5E1] leading-tight">
                    Ingest<br />Data
                  </span>
                </div>

                {/* Center Core: Layered Glowing Orange Processor Cube */}
                <div className="relative z-10 flex items-center justify-center">
                  {/* Outer base floor plate */}
                  <div 
                    className="w-48 h-32 rounded-3xl bg-gradient-to-br from-[#1E293B]/80 to-[#0A0F1D] border border-[#334155]/70 shadow-2xl flex items-center justify-center"
                    style={{
                      transform: 'perspective(600px) rotateX(32deg) rotateZ(-20deg)',
                    }}
                  >
                    {/* Glowing orange circuit ring */}
                    <div className="w-36 h-22 rounded-2xl border-2 border-[#F97316] shadow-[0_0_35px_rgba(249,115,22,0.6)] flex items-center justify-center p-2">
                      {/* Inner Cube Plate with Logo Symbol */}
                      <div className="w-24 h-16 rounded-xl bg-gradient-to-br from-[#1A2338] to-[#0A0E18] border border-[#F97316]/50 flex items-center justify-center shadow-inner">
                        <span className="text-[#F97316] font-mono font-black text-2xl tracking-tighter drop-shadow-[0_2px_8px_rgba(249,115,22,0.8)]">
                          ⚡
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Top-Right Floating Node: Process with AI */}
                <div 
                  className="absolute right-28 sm:right-36 -top-2 z-20 w-24 h-24 rounded-2xl bg-[#0F172A]/90 backdrop-blur-md border border-[#334155]/80 p-3 flex flex-col items-center justify-center text-center shadow-xl transition-transform hover:-translate-y-1"
                  style={{
                    transform: 'perspective(600px) rotateY(-10deg) rotateX(8deg)',
                  }}
                >
                  <div className="h-8 w-8 rounded-lg bg-[#1E293B] flex items-center justify-center text-[#94A3B8] mb-1.5">
                    <Cpu size={18} className="text-[#F97316]" />
                  </div>
                  <span className="text-[10px] font-semibold text-[#CBD5E1] leading-tight">
                    Process<br />with AI
                  </span>
                </div>

                {/* Right Floating Node: Get Insights */}
                <div 
                  className="absolute right-0 sm:right-4 top-20 z-20 w-24 h-24 rounded-2xl bg-[#0F172A]/90 backdrop-blur-md border border-[#334155]/80 p-3 flex flex-col items-center justify-center text-center shadow-xl transition-transform hover:-translate-y-1"
                  style={{
                    transform: 'perspective(600px) rotateY(-18deg) rotateX(10deg)',
                  }}
                >
                  <div className="h-8 w-8 rounded-lg bg-[#1E293B] flex items-center justify-center text-[#94A3B8] mb-1.5">
                    <BarChart3 size={18} className="text-[#10B981]" />
                  </div>
                  <span className="text-[10px] font-semibold text-[#CBD5E1] leading-tight">
                    Get<br />Insights
                  </span>
                </div>

              </div>
            </div>

            {/* Bottom Proof Badges Row */}
            <div className="pt-6 border-t border-[#1E293B]/70 flex flex-wrap items-center gap-6 sm:gap-8 text-xs text-[#94A3B8]">
              <div className="flex items-center gap-2">
                <Zap size={15} className="text-[#F97316]" />
                <span className="font-medium text-[#CBD5E1]">Smart Workflows</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck size={15} className="text-[#F97316]" />
                <span className="font-medium text-[#CBD5E1]">Enterprise Ready</span>
              </div>
              <div className="flex items-center gap-2">
                <Rocket size={15} className="text-[#F97316]" />
                <span className="font-medium text-[#CBD5E1]">Powered by Gemini</span>
              </div>
            </div>

          </div>

          {/* ============================================================== */}
          {/* RIGHT AUTHENTICATION CARD (Columns 8-12) */}
          {/* ============================================================== */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="w-full max-w-[480px] rounded-3xl bg-[#FCFAF6] border border-[#E5E0D5]/70 p-8 sm:p-11 shadow-[0_25px_60px_rgba(0,0,0,0.45)] text-[#1E293B] relative overflow-hidden">
              
              {/* Subtle top-right and bottom-left organic warm ambient gradient */}
              <div className="pointer-events-none absolute -top-16 -right-16 w-44 h-44 bg-[#F97316]/10 rounded-full blur-2xl" />
              <div className="pointer-events-none absolute -bottom-16 -left-16 w-44 h-44 bg-[#A5B4FC]/15 rounded-full blur-2xl" />

              <div className="relative z-10 space-y-6">
                
                {/* Card Title & Subtitle */}
                <div className="text-center space-y-1.5 pt-2">
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight">
                    Welcome Back
                  </h2>
                  <p className="text-xs sm:text-sm text-[#64748B]">
                    Sign in to continue to FlowMind AI
                  </p>
                </div>

                {/* Server Error Alert Banner */}
                {serverError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-[#EF4444]/25 bg-[#EF4444]/10 p-3.5 text-xs text-[#DC2626]"
                  >
                    <AlertCircle size={15} className="mt-0.5 shrink-0" />
                    <p className="leading-snug font-medium">{serverError}</p>
                  </div>
                )}

                {/* Authentication Form */}
                <form onSubmit={handleSubmit} className="space-y-4 pt-1" noValidate>
                  
                  {/* Work Email Field */}
                  <div className="space-y-1.5 text-left">
                    <label 
                      htmlFor="login-email" 
                      className="block text-xs font-bold text-[#1E293B]"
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
                        placeholder="you@company.com"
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
                      <p className="text-xs text-[#EF4444] font-medium pt-0.5">{errors.email}</p>
                    )}
                  </div>

                  {/* Password Field */}
                  <div className="space-y-1.5 text-left">
                    <label 
                      htmlFor="login-password" 
                      className="block text-xs font-bold text-[#1E293B]"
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
                      <p className="text-xs text-[#EF4444] font-medium pt-0.5">{errors.password}</p>
                    )}
                  </div>

                  {/* Remember me & Forgot password Row */}
                  <div className="flex items-center justify-between text-xs pt-1">
                    <label className="flex items-center gap-2 text-[#475569] font-medium cursor-pointer select-none">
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

                  {/* Orange Sign In Button matching reference */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full h-12 rounded-xl bg-gradient-to-r from-[#F97316] via-[#EA580C] to-[#F97316] hover:brightness-105 active:brightness-95 text-white text-sm font-bold tracking-wide shadow-[0_6px_22px_rgba(249,115,22,0.38)] transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {isLoading ? (
                        <span className="inline-block h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                      ) : (
                        <LogIn size={16} />
                      )}
                      <span>Sign In</span>
                    </button>
                  </div>
                </form>

                {/* Divider "or" */}
                <div className="relative my-3 flex items-center justify-center">
                  <div className="w-full border-t border-[#E2E8F0]" />
                  <span className="absolute bg-[#FCFAF6] px-3 text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                    or
                  </span>
                </div>

                {/* Continue with Google button */}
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

                {/* Bottom Registration Link */}
                <div className="pt-2 text-center text-xs text-[#64748B]">
                  <span>Don't have an account? </span>
                  <Link
                    to="/register"
                    className="font-bold text-[#3159C9] hover:text-[#2647A7] transition-colors"
                  >
                    Create one
                  </Link>
                </div>

              </div>
            </div>
          </div>

        </div>
      </main>

      {/* Subtle Bottom Bar Spacer */}
      <div className="h-6 w-full pointer-events-none" />
    </div>
  );
}

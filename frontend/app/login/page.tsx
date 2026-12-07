'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ShieldCheck, LogIn, Lock, Mail, AlertCircle, Loader2, Globe } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { loginWithGoogle, loginWithEmail, isLoggedIn, user } = useAuth();
  const { toast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const isGoogleConfigured = !!clientId && !clientId.includes('YOUR_GOOGLE_CLIENT_ID') && clientId.length > 10;

  // Check if accessing via raw IP address (Google OAuth strictly requires a domain name)
  const [isRawIp, setIsRawIp] = useState(false);
  const [nipDomainUrl, setNipDomainUrl] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname;
      const isIp = /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname);
      setIsRawIp(isIp);
      if (isIp) {
        const port = window.location.port ? `:${window.location.port}` : '';
        setNipDomainUrl(`${window.location.protocol}//${hostname}.nip.io${port}${window.location.pathname}`);
      }
    }
  }, []);

  // Initialize Google Identity Services if client ID is configured
  useEffect(() => {
    if (!isGoogleConfigured || !clientId) return;

    function initGsi() {
      if ((window as any).google?.accounts?.id && !(window as any).__cricpulse_gsi_initialized) {
        (window as any).__cricpulse_gsi_initialized = true;
        (window as any).google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response: any) => {
            if (response.credential) {
              setGoogleLoading(true);
              try {
                await loginWithGoogle(response.credential);
                toast.success('Signed in', 'Welcome to CricPulse!');
                router.push('/');
              } catch (err: any) {
                setErrorMsg(err.message || 'Google sign-in failed');
                toast.error('Google Auth Error', err.message);
              } finally {
                setGoogleLoading(false);
              }
            }
          }
        });
      }
    }

    const existingScript = document.getElementById('google-gsi-script');
    if (!existingScript) {
      const script = document.createElement('script');
      script.id = 'google-gsi-script';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => {
        (window as any).__cricpulse_gsi_loaded = true;
        initGsi();
      };
      document.body.appendChild(script);
    } else {
      initGsi();
    }
  }, [isGoogleConfigured, clientId, loginWithGoogle, router, toast]);

  const handleGoogleClick = async () => {
    setErrorMsg('');
    if (!isGoogleConfigured) {
      return;
    }

    // If on raw IP, redirect to nip.io domain because Google OAuth forbids raw IPs
    if (isRawIp && nipDomainUrl) {
      toast.info('Switching to Domain', 'Google OAuth requires a domain name instead of a raw IP. Redirecting...');
      window.location.href = nipDomainUrl;
      return;
    }

    if ((window as any).google?.accounts?.id) {
      (window as any).google.accounts.id.prompt();
    } else {
      toast.error('Google Service Loading', 'Please wait a moment and try again.');
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (!password || password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      await loginWithEmail(trimmedEmail, password);
      toast.success('Signed In', `Welcome back, ${trimmedEmail}!`);
      router.push('/');
    } catch (err: any) {
      setErrorMsg(err.message || 'Invalid email or password.');
      toast.error('Login Failed', err.message || 'Invalid credentials.');
    } finally {
      setLoading(false);
    }
  };

  if (isLoggedIn) {
    return (
      <div className="max-w-md mx-auto my-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center space-y-4 shadow-sm text-slate-900 dark:text-slate-100 transition-colors">
        <img
          src={user.avatar}
          alt={user.name}
          className="w-16 h-16 rounded-full mx-auto border-2 border-emerald-500 shadow-sm object-cover"
        />
        <h2 className="text-xl font-bold">You are logged in as {user.name}</h2>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Role: {user.role}</span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
        <div className="pt-2 flex gap-3">
          <Link
            href="/"
            className="flex-1 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-slate-100 font-bold text-xs transition"
          >
            Explore Matches 🏏
          </Link>
          {(user.role === 'Admin' || user.role === 'SuperAdmin') && (
            <Link
              href="/admin"
              className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition"
            >
              Admin Panel ⚙️
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto my-8 space-y-6 text-slate-900 dark:text-slate-100 transition-colors">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500 to-teal-500 text-slate-950 flex items-center justify-center text-2xl mx-auto shadow-md">
          🏏
        </div>
        <h1 className="text-2xl sm:text-3xl font-black">Sign In to CricPulse</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Real-time live cricket scoring, tournaments & team analytics
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
        {errorMsg && (
          <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Notice for raw IP users */}
        {isRawIp && nipDomainUrl && (
          <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 space-y-2">
            <div className="font-bold flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>Google Sign-In Domain Required</span>
            </div>
            <p className="text-[11px] leading-relaxed text-amber-700 dark:text-amber-300">
              Google forbids raw static IPs. To use <strong>Continue with Google</strong>, switch to your authorized domain below:
            </p>
            <a
              href={nipDomainUrl}
              className="w-full py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition shadow-sm"
            >
              <span>Switch to nip.io Domain</span>
              <span>↗</span>
            </a>
          </div>
        )}

        {/* Google Primary Button (only shown if Client ID is configured) */}
        {isGoogleConfigured && (
          <>
            <button
              type="button"
              onClick={handleGoogleClick}
              disabled={googleLoading}
              className="w-full min-h-[48px] py-3 px-4 rounded-2xl bg-white hover:bg-slate-50 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 font-bold text-xs sm:text-sm flex items-center justify-center gap-3 shadow-sm active:scale-[0.99] transition-all disabled:opacity-75"
            >
              {googleLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-slate-600" />
              ) : (
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"/>
                  <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.98 0 12s.45 3.82 1.25 5.42l4.03-3.15z"/>
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
                </svg>
              )}
              <span>Continue with Google</span>
            </button>

            <div className="relative flex items-center justify-center">
              <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
              <span className="bg-white dark:bg-slate-900 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 whitespace-nowrap">
                or with email & password
              </span>
            </div>
          </>
        )}

        {/* Email form */}
        <form onSubmit={handleEmailSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <span>Email Address</span>
            </label>
            <input
              type="email"
              placeholder="scorer@cricpulse.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>Password</span>
            </label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:hover:bg-slate-100 dark:text-slate-950 font-black text-sm shadow-sm active:scale-[0.99] transition-all flex items-center justify-center gap-2"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <span className="flex items-center gap-1.5">
                <LogIn className="w-4 h-4" /> Sign In
              </span>
            )}
          </button>
        </form>

        <div className="text-center text-xs text-slate-500 dark:text-slate-400">
          Don&apos;t have an account?{' '}
          <Link href="/signup" className="text-cyan-600 dark:text-cyan-400 font-bold hover:underline">
            Create an account
          </Link>
        </div>

        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-center">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            🔒 Roles (Admin, Scorer, Umpire) are assigned by the Super Admin in the Admin Console.
          </p>
        </div>
      </div>
    </div>
  );
}

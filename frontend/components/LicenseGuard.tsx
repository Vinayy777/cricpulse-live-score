'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ShieldAlert, ShieldCheck, KeyRound, Sparkles, Building2, Calendar, Award, ExternalLink, CheckCircle2, RefreshCw } from 'lucide-react';
import { LicenseStatusDto } from '../types/cricket';
import { cricketApi } from '../lib/api';
import { useToast } from '../context/ToastContext';

interface LicenseContextType {
  license: LicenseStatusDto | null;
  loading: boolean;
  refreshLicense: () => Promise<void>;
  activate: (key: string) => Promise<{ success: boolean; message: string }>;
}

const LicenseContext = createContext<LicenseContextType>({
  license: null,
  loading: true,
  refreshLicense: async () => {},
  activate: async () => ({ success: false, message: '' })
});

export const useLicense = () => useContext(LicenseContext);

function LicenseDetector({ onUrlLicense }: { onUrlLicense: (token: string) => void }) {
  const searchParams = useSearchParams();

  useEffect(() => {
    const lic = searchParams.get('license') || searchParams.get('licenseKey') || searchParams.get('lic');
    if (lic && lic.trim().length > 10) {
      onUrlLicense(lic.trim());
    }
  }, [searchParams, onUrlLicense]);

  return null;
}

export const LicenseGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [license, setLicense] = useState<LicenseStatusDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [activationInput, setActivationInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchStatus = useCallback(async () => {
    try {
      setLoading(true);
      const res = await cricketApi.getLicenseStatus();
      setLicense(res);
      setErrorMsg(null);
    } catch (err: any) {
      setErrorMsg(err.message || 'Unable to verify license server');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleActivate = useCallback(async (key: string): Promise<{ success: boolean; message: string }> => {
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await cricketApi.activateLicense(key.trim());
      if (res.success && res.license) {
        setLicense(res.license);
        toast.success(
          'License Activated!',
          `Successfully registered to ${res.license.organizationName || 'Client Arena'}. Plan: ${res.license.plan}`
        );
        return { success: true, message: res.message };
      } else {
        const msg = res.message || 'Activation failed';
        setErrorMsg(msg);
        toast.error('License Error', msg);
        return { success: false, message: msg };
      }
    } catch (err: any) {
      const msg = err.message || 'Activation error';
      setErrorMsg(msg);
      toast.error('Activation Failed', msg);
      return { success: false, message: msg };
    } finally {
      setIsSubmitting(false);
    }
  }, [toast]);

  const handleUrlLicense = useCallback(async (token: string) => {
    toast.info('Decrypting License', 'Validating encrypted license from URL...');
    const result = await handleActivate(token);
    if (result.success) {
      // Clean query string from browser URL
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.delete('license');
        url.searchParams.delete('licenseKey');
        url.searchParams.delete('lic');
        window.history.replaceState({}, document.title, url.pathname + (url.search ? url.search : ''));
      }
    }
  }, [handleActivate, toast]);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-[#070b14] flex flex-col items-center justify-center text-slate-300">
        <div className="relative flex items-center justify-center">
          <div className="w-16 h-16 border-4 border-cyan-500/20 border-t-cyan-400 rounded-full animate-spin"></div>
          <Sparkles className="absolute w-6 h-6 text-cyan-400 animate-pulse" />
        </div>
        <p className="mt-4 text-sm font-medium tracking-wide text-slate-400">Verifying CricPulse Security & License...</p>
      </div>
    );
  }

  // Unlicensed or Expired Lock Screen
  if (!license || !license.isValid) {
    return (
      <div className="min-h-screen bg-[#060911] text-slate-100 flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
        {/* URL param listener */}
        <Suspense fallback={null}>
          <LicenseDetector onUrlLicense={handleUrlLicense} />
        </Suspense>

        {/* Ambient background glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-red-600/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-10 right-10 w-72 h-72 bg-cyan-600/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="max-w-xl w-full bg-slate-900/90 border border-slate-800 rounded-2xl shadow-2xl p-6 sm:p-8 backdrop-blur-xl relative z-10">
          {/* Header */}
          <div className="flex items-center gap-3 pb-5 border-b border-slate-800">
            <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400 shadow-inner">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white">CricPulse Commercial Edition</h1>
                <span className="px-2 py-0.5 text-[10px] font-semibold bg-red-500/20 text-red-400 border border-red-500/30 rounded-full uppercase">
                  {license?.status || 'Locked'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">Commercial deployment protection & client license verification</p>
            </div>
          </div>

          {/* Status Alert */}
          <div className="mt-5 p-4 rounded-xl bg-red-950/30 border border-red-900/40 text-red-200 text-sm">
            <div className="font-semibold text-red-300 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-red-400" />
              Instance Deactivated
            </div>
            <p className="mt-1 text-xs text-slate-300 leading-relaxed">
              {license?.message || 'A valid encrypted commercial license key issued by the software developer is required to run CricPulse.'}
            </p>
            {license?.organizationName && (
              <div className="mt-3 pt-2.5 border-t border-red-900/30 flex items-center justify-between text-xs text-slate-400">
                <span>Registered To: <strong className="text-slate-200">{license.organizationName}</strong></span>
                <span>Plan: <strong className="text-cyan-300">{license.plan}</strong></span>
              </div>
            )}
          </div>

          {/* Activation Form */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!activationInput.trim()) return;
              await handleActivate(activationInput);
            }}
            className="mt-6 space-y-4"
          >
            <div>
              <label htmlFor="licenseKeyInput" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-cyan-400" /> Enter Encrypted Client License Key
              </label>
              <textarea
                id="licenseKeyInput"
                rows={3}
                value={activationInput}
                onChange={(e) => setActivationInput(e.target.value)}
                placeholder="CP-LIC-eyJvcmciOiJNZXRybyBUdXJmIiwiZXhwIjoxNzk... (Paste developer issued key)"
                className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-cyan-200 font-mono focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 transition placeholder:text-slate-600"
              />
            </div>

            {errorMsg && (
              <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 px-3 py-2 rounded-lg">
                ⚠️ {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting || !activationInput.trim()}
              className="w-full py-3 px-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm rounded-xl shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 transition"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" /> Verifying Server Cryptography...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" /> Activate Client Instance
                </>
              )}
            </button>
          </form>

          {/* Quick URL Tip */}
          <div className="mt-6 p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400">
            <span className="font-semibold text-slate-300">💡 1-Click Client Activation:</span> You can also pass the encrypted key directly in the web URL. When opening CricPulse with <code className="text-cyan-400 font-mono">?license=CP-LIC-...</code>, the server decrypts and activates the installation automatically.
          </div>

          {/* Developer Contact Footer */}
          <div className="mt-6 pt-5 border-t border-slate-800 text-center text-xs text-slate-500">
            <p>Need a commercial turf or tournament license?</p>
            <p className="text-slate-400 mt-0.5">Contact the software developer to acquire or renew your client key.</p>
          </div>
        </div>
      </div>
    );
  }

  // Active License - Render children
  return (
    <LicenseContext.Provider value={{ license, loading, refreshLicense: fetchStatus, activate: handleActivate }}>
      <Suspense fallback={null}>
        <LicenseDetector onUrlLicense={handleUrlLicense} />
      </Suspense>

      {/* Gentle expiration warning if remaining days <= 7 */}
      {license.daysRemaining > 0 && license.daysRemaining <= 7 && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 text-amber-200 px-4 py-2 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2 max-w-7xl mx-auto w-full">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>Client License Expiring Soon:</strong> This instance of CricPulse for <strong>{license.organizationName}</strong> has {license.daysRemaining} days remaining ({license.plan}). Please contact your developer for renewal.
            </span>
          </div>
        </div>
      )}

      {children}
    </LicenseContext.Provider>
  );
};

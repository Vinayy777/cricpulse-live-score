'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../../context/AuthContext';
import { useLicense } from '../../components/LicenseGuard';
import { useToast } from '../../context/ToastContext';
import { cricketApi } from '../../lib/api';
import {
  ShieldCheck,
  ShieldAlert,
  KeyRound,
  Building2,
  Calendar,
  Sparkles,
  Award,
  Layers,
  MapPin,
  Users,
  Trophy,
  Activity,
  Copy,
  Check,
  Lock,
  ExternalLink,
  RefreshCw,
  PlusCircle,
  FileCode2
} from 'lucide-react';

export default function AdminDashboardPage() {
  const { isAdmin, setRole } = useAuth();
  const { license, refreshLicense, activate } = useLicense();
  const { toast } = useToast();

  // License manual input
  const [showActivateModal, setShowActivateModal] = useState(false);
  const [manualLicenseKey, setManualLicenseKey] = useState('');
  const [isActivating, setIsActivating] = useState(false);

  // Developer Generator Modal
  const [showGenModal, setShowGenModal] = useState(false);
  const [devPin, setDevPin] = useState('');
  const [clientOrg, setClientOrg] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [plan, setPlan] = useState('COMMERCIAL_PRO');
  const [validDays, setValidDays] = useState(365);
  const [maxMatches, setMaxMatches] = useState(500);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const handleManualActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualLicenseKey.trim()) return;
    setIsActivating(true);
    try {
      const res = await activate(manualLicenseKey.trim());
      if (res.success) {
        setShowActivateModal(false);
        setManualLicenseKey('');
      }
    } finally {
      setIsActivating(false);
    }
  };

  const handleGenerateLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!devPin || !clientOrg.trim()) {
      toast.error('Validation', 'Please provide Developer PIN and Client Organization Name');
      return;
    }
    setIsGenerating(true);
    try {
      const res = await cricketApi.generateLicense({
        developerMasterPin: devPin,
        clientOrgName: clientOrg.trim(),
        clientContactEmail: clientEmail.trim() || 'client@turf.com',
        plan,
        validDays: Number(validDays),
        maxAllowedMatches: Number(maxMatches)
      });
      if (res.success && res.licenseToken) {
        setGeneratedKey(res.licenseToken);
        toast.success('License Generated', `Encrypted license issued for ${clientOrg}`);
      } else {
        toast.error('Generation Failed', res.message || 'Invalid Developer Master PIN');
      }
    } catch (err: any) {
      toast.error('Error', err.message || 'Failed to generate license');
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = (text: string, isUrl: boolean = false) => {
    if (typeof navigator !== 'undefined') {
      navigator.clipboard.writeText(text);
      if (isUrl) {
        setCopiedUrl(true);
        setTimeout(() => setCopiedUrl(false), 2500);
      } else {
        setCopiedKey(true);
        setTimeout(() => setCopiedKey(false), 2500);
      }
      toast.success('Copied!', isUrl ? 'Client 1-Click Activation URL copied' : 'Encrypted License Token copied');
    }
  };

  const activationUrl = generatedKey && typeof window !== 'undefined'
    ? `${window.location.origin}/?license=${encodeURIComponent(generatedKey)}`
    : '';

  return (
    <div className="min-h-screen text-slate-900 dark:text-slate-100 py-6 space-y-8 pb-20 transition-colors">
      {/* Top Banner / Role Warning */}
      {!isAdmin && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
            <p className="text-sm text-amber-200">
              You are currently viewing as <strong>Viewer</strong>. To edit matches, venues, or licenses, switch to <strong>Admin</strong>.
            </p>
          </div>
          <button
            onClick={() => setRole('Admin')}
            className="px-3.5 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-semibold text-xs rounded-xl border border-amber-500/40 transition"
          >
            Switch to Admin Role
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-600 dark:text-cyan-400 mb-1">
            <Building2 className="w-3.5 h-3.5" /> CricPulse Command Center
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
            Commercial Administration & Control
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Manage your cricket arena licenses, custom box squads, grounds, and tournament schedules
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowActivateModal(true)}
            className="px-4 py-2 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2 transition"
          >
            <KeyRound className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" /> Apply License
          </button>
          <button
            onClick={() => {
              setGeneratedKey(null);
              setShowGenModal(true);
            }}
            className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-2 transition"
          >
            <Lock className="w-3.5 h-3.5" /> Developer License Tool
          </button>
        </div>
      </div>

      {/* Commercial License Status Card */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900/90 via-[#0b1220] to-slate-900/80 border border-cyan-500/30 p-6 shadow-2xl backdrop-blur-xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <div>
                <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">Registered Client Instance</span>
                <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
                  {license?.organizationName || 'CricPulse Community Arena'}
                  <span className="px-2.5 py-0.5 text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full">
                    {license?.status || 'ACTIVE'}
                  </span>
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
              <div className="bg-slate-950/50 border border-slate-800/80 p-3 rounded-xl">
                <span className="text-xs text-slate-500 block">Edition Plan</span>
                <span className="text-sm font-semibold text-cyan-300 font-mono">{license?.plan || 'ENTERPRISE'}</span>
              </div>
              <div className="bg-slate-950/50 border border-slate-800/80 p-3 rounded-xl">
                <span className="text-xs text-slate-500 block">Validity Remaining</span>
                <span className="text-sm font-semibold text-emerald-400">{license?.daysRemaining ?? 365} Days</span>
              </div>
              <div className="bg-slate-950/50 border border-slate-800/80 p-3 rounded-xl">
                <span className="text-xs text-slate-500 block">Matches Quota</span>
                <span className="text-sm font-semibold text-slate-200">
                  {license?.matchesPlayed ?? 0} / {license?.maxMatches ?? 'Unlimited'}
                </span>
              </div>
              <div className="bg-slate-950/50 border border-slate-800/80 p-3 rounded-xl">
                <span className="text-xs text-slate-500 block">Cryptographic Engine</span>
                <span className="text-sm font-semibold text-indigo-300">AES-256-CBC</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
            <button
              onClick={() => refreshLicense()}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-medium border border-slate-700/80 flex items-center justify-center gap-2 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Re-verify Server Key
            </button>
            <button
              onClick={() => setShowActivateModal(true)}
              className="px-4 py-2 bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 rounded-xl text-xs font-semibold border border-cyan-500/40 flex items-center justify-center gap-2 transition"
            >
              <KeyRound className="w-3.5 h-3.5" /> Switch Client License
            </button>
          </div>
        </div>

        {/* Features Checklist */}
        <div className="mt-5 pt-4 border-t border-slate-800/80 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500 font-semibold mr-1">Licensed Features:</span>
          {(license?.features || [
            'LIVE_SCORING',
            'BOX_CRICKET_CUSTOM_SQUADS',
            'LAST_MAN_STANDING',
            'TOURNAMENT_LEAGUES',
            'VENUE_MANAGEMENT'
          ]).map((feat, idx) => (
            <span
              key={idx}
              className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-cyan-300 font-mono text-[11px] flex items-center gap-1.5"
            >
              <Check className="w-3 h-3 text-emerald-400" />
              {feat.replace(/_/g, ' ')}
            </span>
          ))}
        </div>
      </div>

      {/* Admin Modules Grid */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <Layers className="w-5 h-5 text-cyan-600 dark:text-cyan-400" /> Management Modules
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Module 1: Venues */}
          <Link
            href="/admin/venues"
            className="group p-5 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-cyan-500/50 hover:bg-slate-50 dark:hover:bg-slate-900 transition-all shadow-sm flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-3 group-hover:scale-110 transition-transform">
                <MapPin className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
                Turfs & Grounds
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Register artificial turf arenas, configure boundary lengths, surface types & floodlight night availability.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <span>Configure Venues</span>
              <span>→</span>
            </div>
          </Link>

          {/* Module 2: Teams */}
          <Link
            href="/admin/teams"
            className="group p-5 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-cyan-500/50 hover:bg-slate-50 dark:hover:bg-slate-900 transition-all shadow-sm flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 flex items-center justify-center text-blue-600 dark:text-blue-400 mb-3 group-hover:scale-110 transition-transform">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
                Teams & Rosters
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Add team profiles, jersey colors, player rosters, and designate Captains (C) and Wicket-Keepers (WK).
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-semibold text-blue-600 dark:text-blue-400">
              <span>Manage Teams</span>
              <span>→</span>
            </div>
          </Link>

          {/* Module 3: Matches */}
          <Link
            href="/matches/new"
            className="group p-5 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-cyan-500/50 hover:bg-slate-50 dark:hover:bg-slate-900 transition-all shadow-sm flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-200 dark:border-cyan-500/30 flex items-center justify-center text-cyan-600 dark:text-cyan-400 mb-3 group-hover:scale-110 transition-transform">
                <Activity className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
                Launch Match
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Configure box squads (2-11 players), Last Man Standing (LMS) toggle, toss result, and launch live scoring.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-semibold text-cyan-600 dark:text-cyan-400">
              <span>Start Match</span>
              <span>→</span>
            </div>
          </Link>

          {/* Module 4: Tournaments */}
          <Link
            href="/tournaments"
            className="group p-5 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-cyan-500/50 hover:bg-slate-50 dark:hover:bg-slate-900 transition-all shadow-sm flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 mb-3 group-hover:scale-110 transition-transform">
                <Trophy className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
                Tournaments & Points
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                League formats, live points table rankings with automatic Net Run Rate (NRR) computation.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-semibold text-amber-600 dark:text-amber-400">
              <span>View Standings</span>
              <span>→</span>
            </div>
          </Link>

          {/* Module 5: Umpires */}
          <Link
            href="/admin/umpires"
            className="group p-5 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 hover:bg-slate-50 dark:hover:bg-slate-900 transition-all shadow-sm flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-3 group-hover:scale-110 transition-transform">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                Umpires Directory
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Register match officials and umpires with contact credentials and assignments.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <span>Manage Umpires</span>
              <span>→</span>
            </div>
          </Link>

          {/* Module 6: User Roles Management */}
          <Link
            href="/admin/users"
            className="group p-5 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-purple-500/50 hover:bg-slate-50 dark:hover:bg-slate-900 transition-all shadow-sm flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/30 flex items-center justify-center text-purple-600 dark:text-purple-400 mb-3 group-hover:scale-110 transition-transform">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                User Roles & RBAC
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                SuperAdmin control: designate official Scorers, Umpires, and Administrators.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs font-semibold text-purple-400">
              <span>Assign Roles</span>
              <span>→</span>
            </div>
          </Link>

          {/* Module 7: Live API Logs */}
          <a
            href="http://160.250.224.85:5000/api/logs"
            target="_blank"
            rel="noopener noreferrer"
            className="group p-5 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-cyan-500/50 hover:bg-slate-50 dark:hover:bg-slate-900 transition-all shadow-sm flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-200 dark:border-cyan-500/30 flex items-center justify-center text-cyan-600 dark:text-cyan-400 mb-3 group-hover:scale-110 transition-transform">
                <FileCode2 className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
                System Diagnostics & Logs
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Inspect live daily rotating server exception logs directly from SQL & API.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-semibold text-cyan-600 dark:text-cyan-400">
              <span>Open Server Logs</span>
              <span>↗</span>
            </div>
          </a>
        </div>
      </div>

      {/* Manual License Activation Modal */}
      {showActivateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative text-slate-900 dark:text-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-cyan-600 dark:text-cyan-400" /> Apply Commercial Client License
              </h3>
              <button onClick={() => setShowActivateModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white">✕</button>
            </div>

            <form onSubmit={handleManualActivate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Encrypted License Token (CP-LIC-...)
                </label>
                <textarea
                  rows={4}
                  value={manualLicenseKey}
                  onChange={e => setManualLicenseKey(e.target.value)}
                  placeholder="Paste license token issued by the software developer..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-xs text-slate-900 dark:text-cyan-200 font-mono focus:outline-none focus:border-cyan-500 placeholder:text-slate-400"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowActivateModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isActivating || !manualLicenseKey.trim()}
                  className="px-5 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-2"
                >
                  {isActivating ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Verifying...
                    </>
                  ) : (
                    'Activate License'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Developer License Generator Modal */}
      {showGenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-xl w-full p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-cyan-400 uppercase">
                  <Lock className="w-3.5 h-3.5" /> Developer Master Utility
                </div>
                <h3 className="text-xl font-bold text-white">Generate Client Encrypted License</h3>
              </div>
              <button onClick={() => setShowGenModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            {!generatedKey ? (
              <form onSubmit={handleGenerateLicense} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Developer Master PIN *
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Enter Developer PIN (e.g. CRIC_DEV_ADMIN_9988)"
                    value={devPin}
                    onChange={e => setDevPin(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                  />
                  <span className="text-[11px] text-slate-500 mt-0.5 block">
                    Default Developer Master PIN: <code className="text-cyan-400 font-mono">CRIC_DEV_ADMIN_9988</code>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Client Organization / Turf Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Mumbai Box Arena"
                      value={clientOrg}
                      onChange={e => setClientOrg(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Client Contact Email
                    </label>
                    <input
                      type="email"
                      placeholder="e.g. owner@boxcricket.com"
                      value={clientEmail}
                      onChange={e => setClientEmail(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      License Plan
                    </label>
                    <select
                      value={plan}
                      onChange={e => setPlan(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                    >
                      <option value="COMMERCIAL_PRO">COMMERCIAL_PRO</option>
                      <option value="ENTERPRISE_UNLIMITED">ENTERPRISE_UNLIMITED</option>
                      <option value="BOX_CRICKET_PREMIUM">BOX_CRICKET_PREMIUM</option>
                      <option value="TOURNAMENT_EDITION">TOURNAMENT_EDITION</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Validity (Days)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={3650}
                      value={validDays}
                      onChange={e => setValidDays(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Max Matches Quota
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={99999}
                      value={maxMatches}
                      onChange={e => setMaxMatches(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowGenModal(false)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isGenerating || !devPin || !clientOrg.trim()}
                    className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-emerald-950/40 flex items-center gap-2"
                  >
                    {isGenerating ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Encrypting Token...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" /> Issue Encrypted License
                      </>
                    )}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-5 animate-fade-in">
                <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/40 text-emerald-200">
                  <div className="flex items-center gap-2 font-bold text-emerald-300 text-sm">
                    <Check className="w-4 h-4" /> License Generated Successfully!
                  </div>
                  <p className="text-xs text-slate-300 mt-1">
                    Licensed to <strong>{clientOrg}</strong> for {validDays} days ({plan}).
                  </p>
                </div>

                {/* Encrypted Key Box */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1 flex items-center justify-between">
                    <span>Encrypted Client License Key</span>
                    <button
                      onClick={() => copyToClipboard(generatedKey)}
                      className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1 text-[11px]"
                    >
                      {copiedKey ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      {copiedKey ? 'Copied' : 'Copy Key'}
                    </button>
                  </label>
                  <textarea
                    readOnly
                    rows={3}
                    value={generatedKey}
                    className="w-full bg-slate-950 border border-cyan-500/40 rounded-xl p-3 text-xs text-cyan-200 font-mono select-all focus:outline-none"
                  />
                </div>

                {/* 1-Click Activation URL */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1 flex items-center justify-between">
                    <span>1-Click Client Activation URL (Send this to client!)</span>
                    <button
                      onClick={() => copyToClipboard(activationUrl, true)}
                      className="text-emerald-400 hover:text-emerald-300 flex items-center gap-1 text-[11px]"
                    >
                      {copiedUrl ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {copiedUrl ? 'Copied Link' : 'Copy Link'}
                    </button>
                  </label>
                  <input
                    readOnly
                    type="text"
                    value={activationUrl}
                    className="w-full bg-slate-950 border border-emerald-500/40 rounded-xl px-3.5 py-2.5 text-xs text-emerald-200 font-mono select-all focus:outline-none"
                  />
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    Clients can simply click this link in their browser. CricPulse will automatically decrypt and activate their turf installation!
                  </span>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                  <button
                    onClick={() => setGeneratedKey(null)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold"
                  >
                    ← Issue Another License
                  </button>
                  <button
                    onClick={async () => {
                      await activate(generatedKey);
                      setShowGenModal(false);
                    }}
                    className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold"
                  >
                    Activate on this Instance Now
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

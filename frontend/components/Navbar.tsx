'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import { useTheme, AppTheme } from '../context/ThemeContext';
import { ThemeSwitcher } from './ThemeSwitcher';
import { Shield, ShieldAlert, LogOut, User, Users, Trophy, Play, Settings, UserCheck, X } from 'lucide-react';

export const Navbar: React.FC = () => {
  const {
    user,
    role,
    isAdmin,
    isSuperAdmin,
    isScorer,
    isLoggedIn,
    logout
  } = useAuth();

  const { theme, setTheme } = useTheme();
  const pathname = usePathname();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  const themePresets: { id: AppTheme; label: string; icon: string }[] = [
    { id: 'dark', label: 'Dark', icon: '🌙' },
    { id: 'light', label: 'Light', icon: '☀️' },
    { id: 'turf', label: 'Turf', icon: '🌿' },
    { id: 'royal', label: 'Royal', icon: '⚡' }
  ];

  return (
    <header className="sticky top-0 z-50 glass-panel border-b border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-[#0a0f1d]/95 backdrop-blur-md transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
        {/* Brand */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Mobile Menu Toggle */}
          <button
            onClick={() => {
              setShowMobileMenu(!showMobileMenu);
              setShowProfileMenu(false);
            }}
            className="md:hidden w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0"
            aria-label="Toggle menu"
          >
            {showMobileMenu ? '✕' : '☰'}
          </button>

          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-cyan-600 via-teal-500 to-emerald-400 flex items-center justify-center text-lg sm:text-xl shadow-md group-hover:scale-105 transition-transform shrink-0">
              🏏
            </div>
            <div>
              <span className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-white">
                CricPulse
              </span>
              <span className="hidden xs:block text-[9px] sm:text-[10px] uppercase font-bold tracking-widest text-emerald-600 dark:text-cyan-400 -mt-1">
                Live Scoring
              </span>
            </div>
          </Link>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-1 bg-slate-100 dark:bg-slate-900/60 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-medium">
          <Link
            href="/"
            className={`px-3.5 py-1.5 rounded-lg transition-colors ${
              pathname === '/'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800/80'
            }`}
          >
            Matches
          </Link>

          <Link
            href="/tournaments"
            className={`px-3.5 py-1.5 rounded-lg transition-colors ${
              pathname.startsWith('/tournaments')
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800/80'
            }`}
          >
            Tournaments
          </Link>

          <Link
            href="/teams"
            className={`px-3.5 py-1.5 rounded-lg transition-colors ${
              pathname.startsWith('/teams') || pathname.startsWith('/players')
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800/80'
            }`}
          >
            Teams
          </Link>

          {/* Scorer link */}
          {isScorer && (
            <Link
              href="/scorer/1"
              className={`px-3.5 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                pathname.startsWith('/scorer')
                  ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40 font-bold'
                  : 'text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Scorer Console
            </Link>
          )}

          {/* Admin Hub link */}
          {isAdmin && (
            <>
              <Link
                href="/admin"
                className={`px-3.5 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                  pathname === '/admin'
                    ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 font-bold'
                    : 'text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                }`}
              >
                <span>⚙️</span>
                Admin
              </Link>

              <Link
                href="/admin/umpires"
                className={`px-3.5 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                  pathname.startsWith('/admin/umpires')
                    ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40 font-bold'
                    : 'text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                }`}
              >
                <span>👨‍⚖️</span>
                Umpires
              </Link>
            </>
          )}
        </nav>

        {/* Right Section: Theme Switcher & Google Auth Profile / Sign In */}
        <div className="flex items-center gap-2 shrink-0">
          <ThemeSwitcher />

          {/* If Logged In: Profile Pill */}
          {isLoggedIn ? (
            <div className="relative">
              <button
                onClick={() => {
                  setShowProfileMenu(!showProfileMenu);
                  setShowMobileMenu(false);
                }}
                className="flex items-center gap-2 p-1 sm:pr-3 rounded-full sm:rounded-2xl bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm transition-all"
                title="Account Menu"
              >
                <img
                  src={user.avatar || 'https://api.dicebear.com/7.x/initials/svg?seed=User'}
                  alt={user.name}
                  className="w-8 h-8 rounded-full object-cover border border-emerald-500"
                />

                <div className="hidden sm:block text-left">
                  <div className="text-xs font-bold text-slate-900 dark:text-white leading-tight flex items-center gap-1.5">
                    <span>{user.name.split(' ')[0]}</span>
                    <span
                      className={`text-[9px] uppercase px-1.5 py-0.2 rounded font-black ${
                        role === 'SuperAdmin'
                          ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/80 dark:text-purple-300'
                          : role === 'Admin'
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300'
                          : role === 'Scorer'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                          : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {role}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono truncate max-w-[100px]">
                    {user.email}
                  </div>
                </div>

                <span className="text-[10px] text-slate-400 hidden sm:inline">▼</span>
              </button>

              {/* Profile Dropdown (Desktop & Mobile) */}
              {showProfileMenu && (
                <>
                  {/* Backdrop for mobile closing */}
                  <div
                    className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs sm:bg-transparent"
                    onClick={() => setShowProfileMenu(false)}
                  />

                  <div className="fixed sm:absolute bottom-16 sm:bottom-auto sm:top-full inset-x-3 sm:inset-x-auto sm:right-0 mt-2 sm:w-80 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-4 z-50 space-y-3.5 text-slate-900 dark:text-slate-100 animate-in fade-in zoom-in-95 duration-150">
                    {/* User Profile Header */}
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <img
                          src={user.avatar || 'https://api.dicebear.com/7.x/initials/svg?seed=User'}
                          alt={user.name}
                          className="w-11 h-11 rounded-2xl object-cover border border-emerald-500 shadow-sm shrink-0"
                        />
                        <div className="overflow-hidden">
                          <div className="font-bold text-sm truncate">{user.name}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">{user.email}</div>
                          <div className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                            <Shield className="w-3 h-3" />
                            <span>Role: {role}</span>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => setShowProfileMenu(false)}
                        className="sm:hidden p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Mobile Theme Selector inside profile menu */}
                    <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 space-y-2">
                      <div className="text-[11px] font-bold text-slate-600 dark:text-slate-400 flex items-center justify-between">
                        <span>Color Theme:</span>
                        <span className="capitalize text-cyan-600 dark:text-cyan-400">{theme}</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {themePresets.map((t) => (
                          <button
                            key={t.id}
                            onClick={() => setTheme(t.id)}
                            className={`py-1.5 px-2 rounded-xl text-xs font-bold flex flex-col items-center gap-0.5 border transition ${
                              theme === t.id
                                ? 'bg-cyan-600 text-white border-cyan-500 shadow-sm'
                                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <span className="text-sm">{t.icon}</span>
                            <span className="text-[10px]">{t.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Navigation Links according to authorized role */}
                    <div className="space-y-1 text-xs">
                      {isSuperAdmin && (
                        <Link
                          href="/admin/users"
                          onClick={() => setShowProfileMenu(false)}
                          className="w-full text-left p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 font-bold text-purple-700 dark:text-purple-300"
                        >
                          <Users className="w-4 h-4" />
                          <span>User Roles Management</span>
                        </Link>
                      )}

                      {isAdmin && (
                        <>
                          <Link
                            href="/admin"
                            onClick={() => setShowProfileMenu(false)}
                            className="w-full text-left p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 font-semibold"
                          >
                            <Settings className="w-4 h-4 text-amber-500" />
                            <span>Admin Command Center</span>
                          </Link>
                          <Link
                            href="/admin/umpires"
                            onClick={() => setShowProfileMenu(false)}
                            className="w-full text-left p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 font-semibold"
                          >
                            <UserCheck className="w-4 h-4 text-emerald-500" />
                            <span>Umpires Directory</span>
                          </Link>
                        </>
                      )}

                      {isScorer && (
                        <Link
                          href="/scorer/1"
                          onClick={() => setShowProfileMenu(false)}
                          className="w-full text-left p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 font-semibold text-emerald-600 dark:text-emerald-400"
                        >
                          <Play className="w-4 h-4" />
                          <span>Live Scorer Console</span>
                        </Link>
                      )}

                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                        <button
                          onClick={() => {
                            logout();
                            setShowProfileMenu(false);
                          }}
                          className="w-full p-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 flex items-center justify-center gap-2 font-bold transition"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="px-3 sm:px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:hover:bg-slate-100 dark:text-slate-950 font-bold text-xs shadow-sm transition"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>

      {/* Mobile Drawer Menu (Hamburger) */}
      {showMobileMenu && (
        <div className="md:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-3.5 shadow-xl">
          {/* Mobile Theme Selector inside drawer */}
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span>Theme:</span>
              <span className="capitalize text-cyan-600 dark:text-cyan-400 font-bold">{theme}</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {themePresets.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTheme(t.id)}
                  className={`py-2 px-1 rounded-xl text-xs font-bold flex flex-col items-center gap-1 border transition ${
                    theme === t.id
                      ? 'bg-cyan-600 text-white border-cyan-500 shadow-sm'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <span className="text-base">{t.icon}</span>
                  <span className="text-[10px]">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col space-y-1.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
            <Link
              href="/"
              onClick={() => setShowMobileMenu(false)}
              className="p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900 flex items-center gap-2"
            >
              <span>🏏</span>
              <span>Matches Hub</span>
            </Link>
            <Link
              href="/tournaments"
              onClick={() => setShowMobileMenu(false)}
              className="p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900 flex items-center gap-2"
            >
              <span>🏆</span>
              <span>Tournaments & Standings</span>
            </Link>
            <Link
              href="/teams"
              onClick={() => setShowMobileMenu(false)}
              className="p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-900 flex items-center gap-2"
            >
              <span>👥</span>
              <span>Teams & Rosters</span>
            </Link>
            {isScorer && (
              <Link
                href="/scorer/1"
                onClick={() => setShowMobileMenu(false)}
                className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 flex items-center gap-2 font-bold"
              >
                <span>📱</span>
                <span>Scorer Console</span>
              </Link>
            )}
            {isAdmin && (
              <>
                <Link
                  href="/admin"
                  onClick={() => setShowMobileMenu(false)}
                  className="p-2.5 rounded-xl bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 flex items-center gap-2 font-bold"
                >
                  <span>⚙️</span>
                  <span>Admin Command Center</span>
                </Link>
                <Link
                  href="/admin/umpires"
                  onClick={() => setShowMobileMenu(false)}
                  className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 flex items-center gap-2 font-bold"
                >
                  <span>👨‍⚖️</span>
                  <span>Umpires Directory</span>
                </Link>
              </>
            )}

            {isLoggedIn && (
              <button
                onClick={() => {
                  logout();
                  setShowMobileMenu(false);
                }}
                className="w-full text-left p-2.5 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2 font-bold"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out ({user.name.split(' ')[0]})</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation App Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-lg border-t border-slate-200 dark:border-slate-800 px-2 py-1.5 flex items-center justify-around shadow-lg">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all ${
            pathname === '/' ? 'text-emerald-600 dark:text-cyan-400 font-bold' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <span className="text-lg">🏏</span>
          <span className="text-[10px] tracking-tight">Matches</span>
        </Link>

        <Link
          href="/tournaments"
          className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all ${
            pathname.startsWith('/tournaments') ? 'text-emerald-600 dark:text-cyan-400 font-bold' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <span className="text-lg">🏆</span>
          <span className="text-[10px] tracking-tight">Tourneys</span>
        </Link>

        {isScorer && (
          <Link
            href="/scorer/1"
            className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all ${
              pathname.startsWith('/scorer')
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold'
                : 'text-emerald-600 dark:text-emerald-400 font-bold'
            }`}
          >
            <span className="text-lg">📱</span>
            <span className="text-[10px] tracking-tight">Scorer</span>
          </Link>
        )}

        {isAdmin ? (
          <Link
            href="/admin"
            className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all ${
              pathname.startsWith('/admin') ? 'text-amber-600 dark:text-amber-400 font-bold' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <span className="text-lg">⚙️</span>
            <span className="text-[10px] tracking-tight">Admin</span>
          </Link>
        ) : (
          <Link
            href="/teams"
            className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all ${
              pathname.startsWith('/teams') ? 'text-emerald-600 dark:text-cyan-400 font-bold' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <span className="text-lg">👥</span>
            <span className="text-[10px] tracking-tight">Teams</span>
          </Link>
        )}

        {/* Profile / Account Toggle (Opens Profile Menu with Sign Out on Mobile) */}
        {isLoggedIn ? (
          <button
            onClick={() => {
              setShowProfileMenu(!showProfileMenu);
              setShowMobileMenu(false);
            }}
            className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all ${
              showProfileMenu ? 'text-cyan-600 dark:text-cyan-400 font-bold' : 'text-slate-500 dark:text-slate-400'
            }`}
            aria-label="Profile and settings"
          >
            <img
              src={user.avatar || 'https://api.dicebear.com/7.x/initials/svg?seed=User'}
              alt={user.name}
              className={`w-5 h-5 rounded-full object-cover border ${
                showProfileMenu ? 'border-cyan-500 ring-2 ring-cyan-500/40' : 'border-emerald-500'
              }`}
            />
            <span className="text-[10px] tracking-tight">{user.name.split(' ')[0]}</span>
          </button>
        ) : (
          <Link
            href="/login"
            className="flex flex-col items-center justify-center py-1 px-2 rounded-xl text-slate-500 dark:text-slate-400"
          >
            <span className="text-lg">👤</span>
            <span className="text-[10px] tracking-tight">Sign In</span>
          </Link>
        )}
      </div>
    </header>
  );
};

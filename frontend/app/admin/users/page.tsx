'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth, UserRole } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { AppUser } from '../../../types/cricket';
import { cricketApi } from '../../../lib/api';
import { Users, Shield, ArrowLeft, RefreshCw, CheckCircle2, ShieldAlert, Loader2 } from 'lucide-react';

export default function AdminUsersPage() {
  const { isSuperAdmin, isAdmin } = useAuth();
  const { toast } = useToast();

  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const list = await cricketApi.getAllUsers();
      setUsers(list);
    } catch (err: any) {
      toast.error('Load Error', err.message || 'Failed to fetch users from database.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin || isSuperAdmin) {
      loadUsers();
    }
  }, [isAdmin, isSuperAdmin]);

  const handleRoleChange = async (userId: number, newRole: UserRole) => {
    setUpdatingId(userId);
    try {
      await cricketApi.assignUserRole(userId, newRole);
      setUsers(prev => prev.map(u => (u.userId === userId ? { ...u, role: newRole } : u)));
      toast.success('Role Updated', `User #${userId} role changed to ${newRole}.`);
    } catch (err: any) {
      toast.error('Update Failed', err.message || 'Failed to update role in database.');
    } finally {
      setUpdatingId(null);
    }
  };

  if (!isAdmin && !isSuperAdmin) {
    return (
      <div className="max-w-md mx-auto my-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center space-y-4 shadow-sm text-slate-900 dark:text-slate-100">
        <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-xl font-bold">Super Admin Access Required</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Role assignment and user access management is restricted to the Super Administrator.
        </p>
        <Link
          href="/"
          className="inline-block px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-bold text-xs"
        >
          Return Home
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <Link
            href="/admin"
            className="text-xs text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Admin Command Center</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-black mt-1 flex items-center gap-2">
            <span>User Roles & Permissions</span>
            <Users className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage authorized Scorers, Umpires, and Administrators in the SQL Database
          </p>
        </div>

        <button
          onClick={loadUsers}
          disabled={loading}
          className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Users</span>
        </button>
      </div>

      {/* Users Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
        <div className="p-4 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center text-xs">
          <span className="font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Registered Users ({users.length})
          </span>
          <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">
            dbo.AppUsers
          </span>
        </div>

        <div className="overflow-x-auto no-scrollbar">
          {loading ? (
            <div className="py-16 text-center space-y-2 text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-cyan-500" />
              <p className="text-xs">Loading registered users from database...</p>
            </div>
          ) : users.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              No registered users found in database yet.
            </div>
          ) : (
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-3">Provider</th>
                  <th className="py-3 px-3">Current Role</th>
                  <th className="py-3 px-4 text-right">Assign Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {users.map((u) => {
                  const isUpdating = updatingId === u.userId;
                  return (
                    <tr key={u.userId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4 font-semibold flex items-center gap-2.5">
                        <img
                          src={u.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(u.name)}`}
                          alt={u.name}
                          className="w-8 h-8 rounded-full border border-slate-200 dark:border-slate-700 object-cover"
                        />
                        <div>
                          <div className="text-slate-900 dark:text-white font-bold">{u.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono">ID: {u.userId}</div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300 text-xs">
                        {u.email}
                      </td>
                      <td className="py-3 px-3 text-xs">
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                          u.googleId
                            ? 'bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}>
                          {u.googleId ? 'Google' : 'Email'}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          u.role === 'SuperAdmin'
                            ? 'bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800'
                            : u.role === 'Admin'
                            ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                            : u.role === 'Scorer'
                            ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            : u.role === 'Umpire'
                            ? 'bg-cyan-100 dark:bg-cyan-950/80 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}>
                          <Shield className="w-3 h-3" />
                          <span>{u.role}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {isUpdating && <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-500" />}
                          <select
                            value={u.role}
                            disabled={isUpdating}
                            onChange={(e) => handleRoleChange(u.userId, e.target.value as UserRole)}
                            className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1 text-xs text-slate-900 dark:text-white font-medium focus:outline-none focus:border-cyan-500"
                          >
                            <option value="Fan">Fan (Public)</option>
                            <option value="Scorer">Scorer</option>
                            <option value="Umpire">Umpire</option>
                            <option value="Admin">Admin</option>
                            <option value="SuperAdmin">SuperAdmin</option>
                          </select>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}


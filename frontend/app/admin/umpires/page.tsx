'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { Umpire } from '../../../types/cricket';
import { cricketApi } from '../../../lib/api';
import {
  UserCheck,
  Plus,
  Trash2,
  Edit2,
  ArrowLeft,
  Loader2,
  Phone,
  Mail,
  CheckCircle2,
  X,
  Search,
  ShieldAlert,
  Play
} from 'lucide-react';

export default function AdminUmpiresPage() {
  const { isAdmin, setRole } = useAuth();
  const { toast } = useToast();

  const [umpires, setUmpires] = useState<Umpire[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Create form states
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit modal states
  const [editingUmpire, setEditingUmpire] = useState<Umpire | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editIsActive, setEditIsActive] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  const loadUmpires = async () => {
    setLoading(true);
    try {
      const data = await cricketApi.getUmpires();
      setUmpires(data || []);
    } catch (err: any) {
      toast.error('Load Error', err.message || 'Failed to load umpires.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUmpires();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.warning('Name Required', 'Please enter umpire name.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await cricketApi.createUmpire({
        name: name.trim(),
        phoneNumber: phone.trim() || undefined,
        email: email.trim() || undefined,
        isActive: true
      });
      setUmpires(prev => [...prev, created]);
      setName('');
      setPhone('');
      setEmail('');
      toast.success('Umpire Registered', `${created.name} added to directory.`);
    } catch (err: any) {
      toast.error('Create Failed', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const startEdit = (u: Umpire) => {
    setEditingUmpire(u);
    setEditName(u.name);
    setEditPhone(u.phoneNumber || '');
    setEditEmail(u.email || '');
    setEditIsActive(u.isActive ?? true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUmpire) return;
    if (!editName.trim()) {
      toast.warning('Name Required', 'Umpire name cannot be blank.');
      return;
    }

    setIsUpdating(true);
    try {
      const updated = await cricketApi.updateUmpire(editingUmpire.umpireId, {
        umpireId: editingUmpire.umpireId,
        name: editName.trim(),
        phoneNumber: editPhone.trim() || undefined,
        email: editEmail.trim() || undefined,
        isActive: editIsActive
      });

      setUmpires(prev => prev.map(u => (u.umpireId === editingUmpire.umpireId ? updated : u)));
      toast.success('Umpire Updated', `${updated.name} details saved.`);
      setEditingUmpire(null);
    } catch (err: any) {
      toast.error('Update Failed', err.message);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDelete = async (id: number, uName: string) => {
    if (!confirm(`Are you sure you want to remove official "${uName}" from the directory?`)) return;
    try {
      await cricketApi.deleteUmpire(id);
      setUmpires(prev => prev.filter(u => u.umpireId !== id));
      toast.success('Umpire Deleted', `${uName} removed.`);
    } catch (err: any) {
      toast.error('Delete Failed', err.message);
    }
  };

  const filteredUmpires = umpires.filter(u =>
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (u.email && u.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (u.phoneNumber && u.phoneNumber.includes(searchTerm))
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6 text-slate-900 dark:text-slate-100 transition-colors pb-16">
      {/* Role Warning Banner */}
      {!isAdmin && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0" />
            <p className="text-sm text-amber-700 dark:text-amber-200">
              You are viewing as <strong>Guest / Fan</strong>. To add or edit umpires, switch to <strong>Admin</strong>.
            </p>
          </div>
          <button
            onClick={() => setRole('Admin')}
            className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-sm transition"
          >
            Switch to Admin Role
          </button>
        </div>
      )}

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
            <span>Match Umpires & Officials Directory</span>
            <UserCheck className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Register and manage official umpires for live match assignments (0 to 3 officials per game)
          </p>
        </div>

        <Link
          href="/matches/new"
          className="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>Create Match with Umpires</span>
        </Link>
      </div>

      {/* Main Grid: Form on Left, List on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Create Umpire Form */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 space-y-4 shadow-sm h-fit">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-emerald-600" />
              <span>Register New Official</span>
            </h3>
            <span className="text-[10px] font-mono text-slate-400">dbo.Umpires</span>
          </div>

          <form onSubmit={handleCreate} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">
                Full Name *
              </label>
              <input
                type="text"
                placeholder="e.g. Anil Chaudhary"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isSubmitting}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">
                Phone Number (Optional)
              </label>
              <input
                type="tel"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={isSubmitting}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">
                Email Address (Optional)
              </label>
              <input
                type="email"
                placeholder="umpire@cricpulse.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isSubmitting}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:hover:bg-slate-100 dark:text-slate-950 font-black text-xs shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 transition active:scale-[0.99]"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Register Umpire</span>
                </>
              )}
            </button>
          </form>

          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
            <p className="font-semibold text-slate-700 dark:text-slate-300">💡 Match Assignment Rules:</p>
            <p>• Up to 3 umpires can be assigned to any live match (1st, 2nd, and 3rd/TV Umpire).</p>
            <p>• Matches can also be started with 0, 1, or 2 umpires.</p>
          </div>
        </div>

        {/* Right: Umpires Directory List */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                Accredited Umpires ({umpires.length})
              </h3>
              <p className="text-[11px] text-slate-500">Live roster ready for tournament match appointments</p>
            </div>

            {/* Search filter */}
            <div className="relative w-full sm:w-60">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          {loading ? (
            <div className="py-16 text-center text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-cyan-500 mb-2" />
              <p className="text-xs">Loading umpires directory...</p>
            </div>
          ) : filteredUmpires.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400 space-y-3">
              <UserCheck className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto" />
              <p className="font-semibold text-slate-500 dark:text-slate-400">
                {searchTerm ? 'No officials match your search query.' : 'No umpires registered yet.'}
              </p>
              <p className="text-[11px] text-slate-400">Use the form on the left to add your first match umpire.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {filteredUmpires.map((u) => (
                <div
                  key={u.umpireId}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-3 hover:border-slate-300 dark:hover:border-slate-700 transition-all shadow-sm"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-black text-slate-900 dark:text-white text-sm truncate flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${u.isActive !== false ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                        <span className="truncate">{u.name}</span>
                      </div>

                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0 ${
                          u.isActive !== false
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {u.isActive !== false ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    {u.phoneNumber && (
                      <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{u.phoneNumber}</span>
                      </div>
                    )}

                    {u.email && (
                      <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5 truncate">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{u.email}</span>
                      </div>
                    )}

                    <div className="text-[10px] text-slate-400 font-mono">
                      Official ID: #{u.umpireId}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800/80">
                    <button
                      onClick={() => startEdit(u)}
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-cyan-500 text-slate-700 dark:text-slate-300 hover:text-cyan-600 dark:hover:text-cyan-400 text-xs font-semibold flex items-center gap-1.5 transition"
                      title="Edit Umpire Details"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>

                    <button
                      onClick={() => handleDelete(u.umpireId, u.name)}
                      className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 hover:bg-rose-100 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-1.5 transition"
                      title="Delete Umpire"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit Umpire Modal */}
      {editingUmpire && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-cyan-600" />
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                  Edit Official Details
                </h3>
              </div>
              <button
                onClick={() => setEditingUmpire(null)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="editIsActive"
                  checked={editIsActive}
                  onChange={(e) => setEditIsActive(e.target.checked)}
                  className="w-4 h-4 accent-cyan-600 rounded"
                />
                <label htmlFor="editIsActive" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Active for match appointments
                </label>
              </div>

              <div className="flex gap-2.5 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingUmpire(null)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition disabled:opacity-50"
                >
                  {isUpdating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { cricketApi } from '../../../lib/api';
import { Venue } from '../../../types/cricket';
import { useToast } from '../../../context/ToastContext';
import { useAuth } from '../../../context/AuthContext';
import { MapPin, Plus, Edit2, Trash2, Shield, Loader2, Sparkles, AlertCircle } from 'lucide-react';

export default function AdminVenuesPage() {
  const { isAdmin, setRole } = useAuth();
  const { toast } = useToast();
  const [venues, setVenues] = useState<Venue[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingVenue, setEditingVenue] = useState<Venue | null>(null);
  const [deleteConfirmVenue, setDeleteConfirmVenue] = useState<Venue | null>(null);

  // Form fields
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [pitchType, setPitchType] = useState('Artificial Turf');
  const [boundaryLength, setBoundaryLength] = useState(45);
  const [hasFloodlights, setHasFloodlights] = useState(true);

  const loadVenues = async () => {
    setIsLoading(true);
    try {
      const data = await cricketApi.getVenues();
      setVenues(data || []);
    } catch {
      toast.error('Load Error', 'Failed to load grounds/turfs');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadVenues();
  }, []);

  const openCreateModal = () => {
    setEditingVenue(null);
    setName('');
    setCity('');
    setAddress('');
    setPitchType('Artificial Turf');
    setBoundaryLength(45);
    setHasFloodlights(true);
    setShowModal(true);
  };

  const openEditModal = (v: Venue) => {
    setEditingVenue(v);
    setName(v.name);
    setCity(v.city);
    setAddress(v.address || '');
    setPitchType(v.pitchType || 'Artificial Turf');
    setBoundaryLength(Number(v.boundaryLength) || 45);
    setHasFloodlights(v.hasFloodlights ?? true);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !city.trim()) {
      toast.error('Validation Error', 'Please enter Ground Name and City');
      return;
    }

    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      if (editingVenue) {
        const updated = await cricketApi.updateVenue(editingVenue.venueId, {
          name: name.trim(),
          city: city.trim(),
          address: address.trim(),
          pitchType,
          boundaryLength: Number(boundaryLength),
          hasFloodlights
        });
        setVenues(prev => prev.map(v => v.venueId === editingVenue.venueId ? updated : v));
        toast.success('Venue Updated', `Ground '${updated.name}' updated successfully!`);
      } else {
        const created = await cricketApi.createVenue({
          name: name.trim(),
          city: city.trim(),
          address: address.trim(),
          pitchType,
          boundaryLength: Number(boundaryLength),
          hasFloodlights
        });
        setVenues(prev => [...prev, created]);
        toast.success('Venue Created', `Ground '${created.name}' registered successfully!`);
      }
      setShowModal(false);
    } catch (err: any) {
      toast.error('Save Failed', err?.message || 'Error saving ground');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirmVenue) return;
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      await cricketApi.deleteVenue(deleteConfirmVenue.venueId);
      setVenues(prev => prev.filter(v => v.venueId !== deleteConfirmVenue.venueId));
      toast.success('Venue Deleted', `Ground '${deleteConfirmVenue.name}' deleted successfully!`);
      setDeleteConfirmVenue(null);
    } catch (err: any) {
      toast.error('Delete Failed', err?.message || 'Failed to delete ground');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filtered = venues.filter(v =>
    v.name.toLowerCase().includes(search.toLowerCase()) ||
    v.city.toLowerCase().includes(search.toLowerCase()) ||
    (v.address && v.address.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="min-h-screen text-slate-900 dark:text-slate-100 py-6 relative pb-24 transition-colors">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header Navigation */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div>
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 mb-1">
              <Link href="/admin" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">Admin</Link>
              <span>/</span>
              <span className="text-cyan-600 dark:text-cyan-400 font-medium">Turfs & Grounds</span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
              🏟️ Turf & Ground Management
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              Create, customize pitch conditions, and manage local turf stadiums for box & field matches
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/admin/matches"
              className="px-4 py-2 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-medium transition-colors"
            >
              Matches
            </Link>
            <button
              onClick={openCreateModal}
              disabled={isSubmitting}
              className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold rounded-xl shadow-sm flex items-center gap-2 transition-all transform active:scale-95 disabled:opacity-50"
            >
              <Plus className="w-4 h-4" /> Register New Turf
            </button>
          </div>
        </div>

        {/* Filter bar */}
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-white dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="relative w-full sm:w-80">
            <input
              type="text"
              placeholder="Search turf name, city, address..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500 pl-10"
            />
            <span className="absolute left-3.5 top-3 text-slate-400 text-sm">🔍</span>
          </div>

          <div className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <span>Total Registered Turfs:</span>
            <span className="px-2.5 py-0.5 rounded-full bg-cyan-50 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-400 font-bold border border-cyan-200 dark:border-cyan-800">
              {venues.length}
            </span>
          </div>
        </div>

        {/* Grounds Grid */}
        {isLoading ? (
          <div className="py-20 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
            <p className="text-sm">Loading grounds & turfs...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center bg-white dark:bg-slate-900/30 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-8 shadow-sm">
            <span className="text-5xl block mb-3">🏟️</span>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-200">No grounds found</h3>
            <p className="text-slate-500 text-sm max-w-md mx-auto mt-1 mb-4">
              {search ? 'No venues match your search query.' : 'Register your first turf or ground to start scheduling matches.'}
            </p>
            <button
              onClick={openCreateModal}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-semibold"
            >
              ➕ Add Turf Now
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map(v => (
              <div
                key={v.venueId}
                className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-cyan-500/50 rounded-2xl p-5 shadow-sm hover:shadow-md flex flex-col justify-between transition-all group text-slate-900 dark:text-slate-100"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <h3 className="text-lg font-bold text-white group-hover:text-cyan-400 transition-colors">
                      {v.name}
                    </h3>
                    <span className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-emerald-950 text-emerald-400 border border-emerald-800">
                      📍 {v.city}
                    </span>
                  </div>

                  <p className="text-sm text-slate-400 mb-4 line-clamp-2">
                    {v.address || 'Standard local box cricket arena'}
                  </p>

                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-300 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80 mb-4">
                    <div>
                      <span className="text-slate-500 block">Surface</span>
                      <span className="font-semibold text-emerald-300">{v.pitchType || 'Artificial Turf'}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Boundary</span>
                      <span className="font-semibold">{v.boundaryLength ? `${v.boundaryLength}m` : '35-50m'}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Floodlights</span>
                      <span className="font-semibold">{v.hasFloodlights !== false ? '⚡ Yes (Night)' : '☀️ Day Only'}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Venue ID</span>
                      <span className="font-mono text-slate-400">#{v.venueId}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800/60">
                  <button
                    onClick={() => openEditModal(v)}
                    disabled={isSubmitting}
                    className="px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-1.5"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => setDeleteConfirmVenue(v)}
                    disabled={isSubmitting}
                    className="px-3.5 py-1.5 text-xs font-medium text-rose-400 hover:text-rose-300 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-900/50 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create / Edit Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-5">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <span>{editingVenue ? '✏️ Edit Turf / Ground' : '🏟️ Register New Turf'}</span>
                </h3>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-slate-400 hover:text-white text-lg font-bold"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Ground / Turf Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Shivaji Park Box Turf"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Mumbai"
                      value={city}
                      onChange={e => setCity(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Pitch Surface
                    </label>
                    <select
                      value={pitchType}
                      onChange={e => setPitchType(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                    >
                      <option value="Artificial Turf">Artificial Turf</option>
                      <option value="Astro Turf Box">Astro Turf Box</option>
                      <option value="Natural Grass">Natural Grass</option>
                      <option value="Concrete Pitch">Concrete Pitch</option>
                      <option value="Matting Pitch">Matting Pitch</option>
                      <option value="Clay / Red Soil">Clay / Red Soil</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Address / Landmark
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Dadar West, Near Mayor Bungalow"
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Boundary Length (meters)
                    </label>
                    <input
                      type="number"
                      min={15}
                      max={100}
                      value={boundaryLength}
                      onChange={e => setBoundaryLength(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                    />
                    <span className="text-[11px] text-slate-500 mt-0.5 block">Box turf typical: 25-45m</span>
                  </div>

                  <div className="flex flex-col justify-center">
                    <label className="block text-xs font-semibold text-slate-300 mb-2">
                      Lighting & Facilities
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-sm text-slate-200">
                      <input
                        type="checkbox"
                        checked={hasFloodlights}
                        onChange={e => setHasFloodlights(e.target.checked)}
                        className="w-4 h-4 text-emerald-600 bg-slate-950 border-slate-700 rounded focus:ring-emerald-500"
                      />
                      <span>⚡ Floodlights Available (Night Match)</span>
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800 mt-6">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    disabled={isSubmitting}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-semibold shadow-lg shadow-emerald-950/30 transition-all active:scale-95 disabled:opacity-50 flex items-center gap-2"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <span>{editingVenue ? 'Save Changes' : 'Register Ground'}</span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {deleteConfirmVenue && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl">
              <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                <span className="text-rose-500">⚠️</span> Confirm Delete Ground
              </h3>
              <p className="text-slate-300 text-sm mb-4">
                Are you sure you want to delete <strong className="text-white">{deleteConfirmVenue.name}</strong> ({deleteConfirmVenue.city})?
                Existing matches scheduled at this ground will keep their record.
              </p>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmVenue(null)}
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm font-semibold disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-sm font-semibold shadow-lg shadow-rose-950/30 disabled:opacity-50 flex items-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Deleting...</span>
                    </>
                  ) : (
                    <span>Yes, Delete</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

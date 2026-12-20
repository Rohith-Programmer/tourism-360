import React, { useState } from 'react';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  ExternalLink,
  Loader2,
  MessageSquare,
  Pencil,
  PhoneCall,
  Plus,
  Star,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { db } from '../../lib/firebase';
import type { EmergencyContact } from '../../types/tourism';
import {
  MAX_EMERGENCY_CONTACTS,
  buildEmergencyContactPayload,
  buildEmergencyShareMessage,
  buildSmsHref,
  buildWhatsAppHref,
  digitsOnlyPhone,
  validateEmergencyContactInput,
} from '../../utils/safetyUtils';
import { formatFriendlyFirestoreError } from '../../utils/tripPersistence';

interface EmergencyContactsPanelProps {
  userId: string;
  userName: string;
  contacts: EmergencyContact[];
  loading: boolean;
  latitude: number | null;
  longitude: number | null;
  manualLocationText: string;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const RELATIONSHIP_OPTIONS = [
  'Family',
  'Spouse / Partner',
  'Parent',
  'Sibling',
  'Friend',
  'Local Host',
  'Tour Guide',
  'Travel Companion',
  'Other',
];

export const EmergencyContactsPanel: React.FC<EmergencyContactsPanelProps> = ({
  userId,
  userName,
  contacts,
  loading,
  latitude,
  longitude,
  manualLocationText,
  onNotify,
}) => {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relationship, setRelationship] = useState('Family');
  const [isPrimary, setIsPrimary] = useState(false);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const shareMessage = buildEmergencyShareMessage({
    latitude,
    longitude,
    manualLocationText,
    userName,
    isSos: false,
  });

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setPhone('');
    setRelationship('Family');
    setIsPrimary(contacts.length === 0);
    setNotes('');
    setFormError(null);
    setFormOpen(false);
  };

  const openAddForm = () => {
    if (contacts.length >= MAX_EMERGENCY_CONTACTS) {
      onNotify(`You can store up to ${MAX_EMERGENCY_CONTACTS} emergency contacts.`, 'error');
      return;
    }
    setEditingId(null);
    setName('');
    setPhone('');
    setRelationship('Family');
    setIsPrimary(contacts.length === 0);
    setNotes('');
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (contact: EmergencyContact) => {
    setEditingId(contact.id);
    setName(contact.name);
    setPhone(contact.phone);
    setRelationship(contact.relationship);
    setIsPrimary(Boolean(contact.isPrimary));
    setNotes(contact.notes || '');
    setFormError(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setFormError(null);

    const check = validateEmergencyContactInput({
      name,
      phone,
      relationship,
      isPrimary,
      notes,
    });
    if (!check.valid || !check.sanitized) {
      setFormError(check.error || 'Please check contact details.');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateDoc(doc(db, 'users', userId, 'emergencyContacts', editingId), {
          name: check.sanitized.name,
          phone: check.sanitized.phone,
          relationship: check.sanitized.relationship,
          isPrimary: check.sanitized.isPrimary,
          notes: check.sanitized.notes || '',
          updatedAt: serverTimestamp(),
        });
        onNotify(`Updated contact "${check.sanitized.name}".`);
      } else {
        if (contacts.length >= MAX_EMERGENCY_CONTACTS) {
          setFormError(`Maximum of ${MAX_EMERGENCY_CONTACTS} contacts reached.`);
          return;
        }
        const contactId = `ec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const payload = buildEmergencyContactPayload({
          id: contactId,
          userId,
          name: check.sanitized.name,
          phone: check.sanitized.phone,
          relationship: check.sanitized.relationship,
          isPrimary: check.sanitized.isPrimary,
          notes: check.sanitized.notes,
        });
        await setDoc(doc(db, 'users', userId, 'emergencyContacts', contactId), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        onNotify(`Saved trusted contact "${check.sanitized.name}".`);
      }
      resetForm();
    } catch (err) {
      const msg = formatFriendlyFirestoreError(err);
      setFormError(msg);
      onNotify(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePrimary = async (contact: EmergencyContact) => {
    setBusyId(contact.id);
    try {
      await updateDoc(doc(db, 'users', userId, 'emergencyContacts', contact.id), {
        isPrimary: !contact.isPrimary,
        updatedAt: serverTimestamp(),
      });
      onNotify(
        !contact.isPrimary
          ? `"${contact.name}" marked as a primary emergency contact.`
          : `"${contact.name}" removed from primary contacts.`
      );
    } catch (err) {
      onNotify(formatFriendlyFirestoreError(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (contact: EmergencyContact) => {
    setBusyId(contact.id);
    try {
      await deleteDoc(doc(db, 'users', userId, 'emergencyContacts', contact.id));
      setConfirmDeleteId(null);
      onNotify(`Deleted emergency contact "${contact.name}".`);
    } catch (err) {
      onNotify(formatFriendlyFirestoreError(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="bg-white border border-emerald-100 rounded-xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <Users className="w-4 h-4" />
            <span>Private to Your Account</span>
          </div>
          <h2 className="font-display text-2xl font-semibold text-slate-900">
            Emergency Contact Management
          </h2>
          <p className="text-xs text-slate-600">
            Store up to {MAX_EMERGENCY_CONTACTS} trusted people. Only your signed-in account can
            view, edit, or delete these contacts.
          </p>
        </div>
        {!formOpen && (
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Trusted Contact</span>
          </button>
        )}
      </div>

      {/* Add / Edit Contact Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="bg-[#F9FBF9] border border-emerald-200 rounded-xl p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              {editingId ? 'Edit Emergency Contact' : 'Add Trusted Contact'}
            </h3>
            <button
              type="button"
              onClick={resetForm}
              aria-label="Close contact form"
              className="p-1 text-slate-500 hover:text-slate-900"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="ec-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name *
              </label>
              <input
                id="ec-name"
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Priya Sharma"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="ec-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                Phone Number *
              </label>
              <input
                id="ec-phone"
                type="tel"
                required
                maxLength={24}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g., +91 98765 43210"
                className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="ec-rel" className="block text-xs font-semibold text-slate-700 mb-1">
                Relationship *
              </label>
              <select
                id="ec-rel"
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {RELATIONSHIP_OPTIONS.map((rel) => (
                  <option key={rel} value={rel}>
                    {rel}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ec-notes" className="block text-xs font-semibold text-slate-700 mb-1">
                Notes (optional)
              </label>
              <input
                id="ec-notes"
                type="text"
                maxLength={200}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Speaks Hindi & English"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isPrimary}
              onChange={(e) => setIsPrimary(e.target.checked)}
              className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
            />
            <span>Mark as Primary Emergency Contact (prioritized in SOS share actions)</span>
          </label>

          {formError && (
            <div role="alert" className="text-xs text-orange-900 bg-orange-50 border border-orange-200 rounded-lg px-3 py-2">
              {formError}
            </div>
          )}

          <div className="flex flex-wrap gap-2.5">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white text-xs font-semibold rounded-lg"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserCheck className="w-3.5 h-3.5" />}
              <span>{editingId ? 'Save Changes' : 'Save Contact'}</span>
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Contacts List */}
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-700" />
          <span>Loading your emergency contacts…</span>
        </div>
      ) : contacts.length === 0 ? (
        <div className="bg-[#FBFDFB] border border-dashed border-emerald-200 rounded-xl p-8 text-center space-y-2">
          <Users className="w-7 h-7 text-emerald-700/70 mx-auto" />
          <p className="text-sm font-semibold text-slate-900">No emergency contacts added yet</p>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Add family, friends, or a trusted local host so you can prepare SOS and location-sharing
            messages quickly whenever needed.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {contacts.map((contact) => {
            const isBusy = busyId === contact.id;
            return (
              <div
                key={contact.id}
                className={`rounded-xl border p-4 space-y-3 ${
                  contact.isPrimary
                    ? 'bg-emerald-50/40 border-emerald-300'
                    : 'bg-white border-emerald-100'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display text-base font-semibold text-slate-900 truncate">
                        {contact.name}
                      </h3>
                      {contact.isPrimary && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                          <Star className="w-2.5 h-2.5 fill-emerald-700 text-emerald-700" />
                          Primary
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600">{contact.relationship}</p>
                    <p className="text-sm font-mono-tabular font-medium text-slate-900">
                      {contact.phone}
                    </p>
                    {contact.notes && (
                      <p className="text-xs text-slate-500 pt-0.5">{contact.notes}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleTogglePrimary(contact)}
                      title={contact.isPrimary ? 'Remove primary status' : 'Mark as primary contact'}
                      aria-label={
                        contact.isPrimary
                          ? `Remove primary status from ${contact.name}`
                          : `Mark ${contact.name} as primary contact`
                      }
                      className={`p-1.5 rounded-lg border transition-colors ${
                        contact.isPrimary
                          ? 'border-emerald-300 bg-emerald-100 text-emerald-800'
                          : 'border-slate-200 text-slate-500 hover:bg-emerald-50'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${contact.isPrimary ? 'fill-emerald-700' : ''}`} />
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openEditForm(contact)}
                      aria-label={`Edit ${contact.name}`}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {confirmDeleteId === contact.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(contact)}
                          className="px-2 py-1 text-[11px] font-semibold bg-red-600 hover:bg-red-700 text-white rounded-md"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 text-[11px] font-medium border border-slate-300 rounded-md text-slate-600"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(contact.id)}
                        aria-label={`Delete ${contact.name}`}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-red-600 hover:border-red-200"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-emerald-100/80">
                  <a
                    href={`tel:${digitsOnlyPhone(contact.phone)}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>Call</span>
                  </a>
                  <a
                    href={buildSmsHref([contact.phone], shareMessage)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-emerald-200 hover:bg-emerald-50 text-emerald-900 text-xs font-semibold rounded-lg"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Share via SMS</span>
                  </a>
                  <a
                    href={buildWhatsAppHref(contact.phone, shareMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

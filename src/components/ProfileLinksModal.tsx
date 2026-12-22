import React, { useEffect, useState } from 'react';
import { ExternalLink, Link2, X } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';

interface ProfileLinksModalProps {
  open: boolean;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function ProfileLinksModal({ open, onClose, onNotify }: ProfileLinksModalProps) {
  const { profileLinks, saveProfileLinks, isOwner } = usePortfolio();
  const [behance, setBehance] = useState(profileLinks.behance);
  const [grabcad, setGrabcad] = useState(profileLinks.grabcad);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setBehance(profileLinks.behance);
    setGrabcad(profileLinks.grabcad);
    setErrorMsg('');
  }, [open, profileLinks]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const normalizeUrl = (raw: string): string => {
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    try {
      const next = {
        behance: normalizeUrl(behance),
        grabcad: normalizeUrl(grabcad),
      };
      const syncedToCloud = await saveProfileLinks(next);
      onNotify(
        syncedToCloud
          ? 'Behance & GrabCAD links saved to cloud'
          : 'Behance & GrabCAD links saved locally (sign in as Owner to sync globally)'
      );
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save profile links');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-links-title"
      onClick={onClose}
    >
      <div
        className="glass-modal w-full max-w-[470px] p-6 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/12">
          <div className="flex items-center gap-2.5">
            <Link2 className="w-5 h-5 text-sky-300" />
            <h2 id="profile-links-title" className="font-display text-lg font-bold text-white">
              Behance &amp; GrabCAD Profiles
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Profile Links"
            className="glass-icon-btn text-white/80 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-white/65 mt-4 leading-relaxed">
          Add your Behance and GrabCAD profile links for the homepage footer and Contact card.
          {isOwner
            ? ' Changes sync automatically to Firestore for all visitors.'
            : ' Sign in as owner to sync these links across all visitors.'}
        </p>

        <form onSubmit={handleSave} className="mt-4 space-y-3.5">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-white/80">Behance Profile URL</label>
              {behance.trim() && (
                <a
                  href={normalizeUrl(behance)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-sky-300 hover:text-sky-200"
                >
                  <span>Test</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            <input
              type="text"
              maxLength={400}
              value={behance}
              onChange={(e) => setBehance(e.target.value)}
              placeholder="https://www.behance.net/your-username"
              className="w-full h-[42px] px-3.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-white/80">GrabCAD Profile URL</label>
              {grabcad.trim() && (
                <a
                  href={normalizeUrl(grabcad)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-sky-300 hover:text-sky-200"
                >
                  <span>Test</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            <input
              type="text"
              maxLength={400}
              value={grabcad}
              onChange={(e) => setGrabcad(e.target.value)}
              placeholder="https://grabcad.com/your-username"
              className="w-full h-[42px] px-3.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="glass-pill h-[40px] px-4 text-xs font-medium text-white/80 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-[40px] px-5 rounded-full bg-[#f4f6fb] text-[#0f172a] font-display text-xs font-semibold hover:bg-white cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Profiles'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

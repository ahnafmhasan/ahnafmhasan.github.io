import React, { useEffect, useState } from 'react';
import { CloudUpload, X } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';

interface CloudinarySettingsModalProps {
  open: boolean;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function CloudinarySettingsModal({
  open,
  onClose,
  onNotify,
}: CloudinarySettingsModalProps) {
  const { cloudinarySettings, saveCloudinarySettings } = usePortfolio();
  const [cloudName, setCloudName] = useState(cloudinarySettings.cloudName);
  const [uploadPreset, setUploadPreset] = useState(cloudinarySettings.uploadPreset);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setCloudName(cloudinarySettings.cloudName);
    setUploadPreset(cloudinarySettings.uploadPreset);
    setErrorMsg('');
  }, [open, cloudinarySettings]);

  if (!open) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    try {
      await saveCloudinarySettings({ cloudName, uploadPreset });
      onNotify('Cloudinary upload settings saved');
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save Cloudinary settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloudinary-modal-title"
      onClick={onClose}
    >
      <div
        className="glass-modal w-full max-w-[460px] p-6 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/12">
          <div className="flex items-center gap-2.5">
            <CloudUpload className="w-5 h-5 text-sky-300" />
            <h2 id="cloudinary-modal-title" className="font-display text-lg font-bold text-white">
              Cloudinary Upload Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="glass-icon-btn text-white/80 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-white/65 mt-4 leading-relaxed">
          Enter your Cloudinary Cloud Name and Unsigned Upload Preset to upload badge PNGs, CAD
          renders, and media covers straight from your phone or laptop.
        </p>

        <form onSubmit={handleSave} className="mt-4 space-y-3.5">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-white/75 mb-1.5">Cloud Name</label>
            <input
              type="text"
              maxLength={120}
              value={cloudName}
              onChange={(e) => setCloudName(e.target.value)}
              placeholder="e.g. dxy123abc"
              className="w-full h-[42px] px-3.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-white/75 mb-1.5">
              Unsigned Upload Preset
            </label>
            <input
              type="text"
              maxLength={120}
              value={uploadPreset}
              onChange={(e) => setUploadPreset(e.target.value)}
              placeholder="e.g. portfolio_unsigned"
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
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

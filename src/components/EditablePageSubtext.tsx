import React, { useState } from 'react';
import { Edit3, RotateCcw, X } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';

interface EditablePageSubtextProps {
  pageKey: string;
  defaultText: string;
  className?: string;
  onNotify?: (msg: string) => void;
  placeholder?: string;
  label?: string;
}

export function EditablePageSubtext({
  pageKey,
  defaultText,
  className = 'text-sm font-normal text-[#475569] mt-1.5 leading-relaxed',
  onNotify,
  placeholder = 'Write a concise subtext or description for this page...',
  label = 'Page Subtext',
}: EditablePageSubtextProps) {
  const { isOwner, pageSubtexts, savePageSubtext, resetPageSubtext } = usePortfolio();
  const hasOverride = Object.prototype.hasOwnProperty.call(pageSubtexts, pageKey);
  const displayedText = hasOverride ? pageSubtexts[pageKey] : defaultText;

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleOpen = () => {
    setDraft(displayedText);
    setErrorMsg('');
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSaving(true);
    try {
      await savePageSubtext(pageKey, draft);
      onNotify?.('Subtext updated');
      setOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save subtext.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setErrorMsg('');
    setSaving(true);
    try {
      await resetPageSubtext(pageKey);
      onNotify?.('Default subtext restored');
      setOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to reset subtext.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className={`group/subtext flex items-start gap-2.5 ${className ? '' : ''}`}>
        {displayedText ? (
          <p className={className}>{displayedText}</p>
        ) : isOwner ? (
          <p className="text-xs italic text-[#94A3B8] mt-1.5">No subtext set</p>
        ) : null}

        {isOwner && (
          <button
            type="button"
            onClick={handleOpen}
            aria-label={`Edit ${label.toLowerCase()}`}
            title="Edit subtext"
            className="mt-1.5 shrink-0 h-6 px-2 rounded-none bg-white/65 hover:bg-white border border-[#CBD6EA] hover:border-[var(--min-primary,var(--hub-primary,#0B33A6))] text-[11px] font-medium text-[#475569] hover:text-[var(--min-primary,var(--hub-primary,#0B33A6))] inline-flex items-center gap-1 transition-all cursor-pointer"
          >
            <Edit3 className="w-3 h-3" />
            <span className="hidden sm:inline">Edit</span>
          </button>
        )}
      </div>

      {open && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-[#0F172A]/50 backdrop-blur-[2px] overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`edit-subtext-${pageKey}`}
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-[500px] rounded-none bg-white border border-[#CBD6EA] shadow-2xl p-6 sm:p-7 text-[#0F172A] my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
              <div>
                <p className="text-xs text-[#0B33A6] font-medium">Owner Admin</p>
                <h2
                  id={`edit-subtext-${pageKey}`}
                  className="font-sans text-xl font-semibold text-[#0F2C8A]"
                >
                  Edit {label}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close subtext editor"
                className="w-9 h-9 rounded-none border border-[#CBD6EA] hover:border-[#0B33A6] inline-flex items-center justify-center text-[#334155] hover:text-[#0B33A6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-none bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  Subtext ({draft.length}/500)
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={placeholder}
                  className="w-full p-3 rounded-none bg-[#F8FAFC] border border-[#CBD6EA] text-sm text-[#0F172A] focus:outline-none focus:border-[#0B33A6] resize-y"
                />
              </div>

              <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2.5">
                <div>
                  {hasOverride && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleReset()}
                      className="h-[38px] px-3.5 rounded-none bg-white border border-[#CBD6EA] hover:border-[#0B33A6] text-xs font-medium text-[#475569] hover:text-[#0B33A6] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restore Default</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="h-[40px] px-4 rounded-none bg-white border border-[#CBD6EA] text-xs font-medium text-[#334155] hover:border-[#0B33A6] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="h-[40px] px-5 rounded-none bg-[#0B33A6] hover:bg-[#082680] text-sm font-medium text-white transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : 'Save Subtext'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

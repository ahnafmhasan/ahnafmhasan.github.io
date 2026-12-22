import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { CARD_PALETTES } from '../data/cardThemes';
import { usePortfolio } from '../context/PortfolioContext';
import {
  AccentTone,
  CustomSegment,
  CustomSegmentLayout,
  CustomSegmentScope,
} from '../types/portfolio';

interface CustomSegmentModalProps {
  open: boolean;
  scope: CustomSegmentScope;
  scopeLabel?: string;
  editingSegment?: CustomSegment | null;
  defaultOrder?: number;
  allowLayoutChoice?: boolean;
  defaultLayout?: CustomSegmentLayout;
  defaultTone?: AccentTone;
  onClose: () => void;
  onCreated?: (segment: CustomSegment) => void;
  onDeleted?: (segmentId: string) => void;
  onNotify: (msg: string) => void;
}

const SEGMENT_SWATCHES: { tone: AccentTone; label: string; gradient: string }[] = [
  { tone: 'cyan', label: 'Ocean', gradient: CARD_PALETTES.cyan.swatch },
  { tone: 'emerald', label: 'Emerald', gradient: CARD_PALETTES.emerald.swatch },
  { tone: 'violet', label: 'Amethyst', gradient: CARD_PALETTES.violet.swatch },
  { tone: 'rose', label: 'Crimson', gradient: CARD_PALETTES.rose.swatch },
  { tone: 'amber', label: 'Tangerine', gradient: CARD_PALETTES.amber.swatch },
  { tone: 'slate', label: 'Steel', gradient: CARD_PALETTES.slate.swatch },
];

const LAYOUT_OPTIONS: { id: CustomSegmentLayout; label: string; hint: string }[] = [
  { id: 'showcase', label: 'Showcase Tabs', hint: 'Tabbed showcase with multi-photos & videos' },
  { id: 'gallery', label: 'Image Gallery', hint: 'Grid of visual cards & lightbox preview' },
  { id: 'list', label: 'Curated List', hint: 'Numbered rows with links & descriptions' },
  { id: 'timeline', label: 'Timeline', hint: 'Vertical milestone timeline with dates' },
];

export function CustomSegmentModal({
  open,
  scope,
  scopeLabel = 'Page',
  editingSegment = null,
  defaultOrder = 1,
  allowLayoutChoice = true,
  defaultLayout = 'showcase',
  defaultTone = 'cyan',
  onClose,
  onCreated,
  onDeleted,
  onNotify,
}: CustomSegmentModalProps) {
  const { createCustomSegment, updateCustomSegment, deleteCustomSegment } = usePortfolio();

  const [title, setTitle] = useState('');
  const [headline, setHeadline] = useState('');
  const [description, setDescription] = useState('');
  const [layout, setLayout] = useState<CustomSegmentLayout>(defaultLayout);
  const [accentTone, setAccentTone] = useState<AccentTone>(defaultTone);
  const [order, setOrder] = useState(defaultOrder);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    setConfirmDelete(false);
    if (editingSegment) {
      setTitle(editingSegment.title);
      setHeadline(editingSegment.headline);
      setDescription(editingSegment.description);
      setLayout(editingSegment.layout);
      setAccentTone(editingSegment.accentTone);
      setOrder(editingSegment.order);
    } else {
      setTitle('');
      setHeadline('');
      setDescription('');
      setLayout(defaultLayout);
      setAccentTone(defaultTone);
      setOrder(defaultOrder);
    }
  }, [open, editingSegment, defaultLayout, defaultTone, defaultOrder]);

  if (!open) return null;

  const isInlineScope = !allowLayoutChoice;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!title.trim()) {
      setErrorMsg('Segment title is required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        scope: editingSegment ? editingSegment.scope : scope,
        title: title.trim(),
        headline: headline.trim(),
        description: description.trim(),
        layout: allowLayoutChoice ? layout : defaultLayout,
        accentTone,
        order,
      };
      if (editingSegment) {
        await updateCustomSegment(editingSegment.id, payload, editingSegment.title);
        onNotify('Segment updated');
      } else {
        const created = await createCustomSegment(payload);
        onNotify(`Added "${created.title}" segment`);
        onCreated?.(created);
      }
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save segment.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingSegment) return;
    setSaving(true);
    setErrorMsg('');
    try {
      await deleteCustomSegment(editingSegment.id);
      onNotify('Segment deleted');
      onDeleted?.(editingSegment.id);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not delete segment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-[#0F172A]/50 backdrop-blur-[2px] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-segment-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[540px] max-h-[90dvh] overflow-y-auto rounded-none bg-white border border-[#CBD6EA] shadow-2xl p-6 sm:p-7 text-[#0F172A] my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
          <div>
            <p className="text-xs text-[#0B33A6] font-medium">Owner Admin · {scopeLabel}</p>
            <h2
              id="custom-segment-modal-title"
              className="font-sans text-xl font-semibold text-[#0F2C8A]"
            >
              {editingSegment ? 'Edit Segment' : 'Add Segment'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close segment modal"
            className="w-9 h-9 rounded-none border border-[#CBD6EA] hover:border-[#0B33A6] inline-flex items-center justify-center text-[#334155] hover:text-[#0B33A6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-none bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#334155] mb-1.5">
                Segment Title *
              </label>
              <input
                type="text"
                required
                maxLength={60}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  isInlineScope ? 'e.g. Research & Publications' : 'e.g. Simulations / Prototypes'
                }
                className="w-full h-[42px] px-3.5 rounded-none bg-[#F8FAFC] border border-[#CBD6EA] text-sm text-[#0F172A] focus:outline-none focus:border-[#0B33A6]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">
                Order <span className="text-[#64748B] font-normal">(1 = first)</span>
              </label>
              <input
                type="number"
                min={0}
                max={999}
                value={order}
                onChange={(e) => setOrder(Number(e.target.value) || 0)}
                className="w-full h-[42px] px-3 rounded-none bg-[#F8FAFC] border border-[#CBD6EA] text-xs text-[#0F172A] tabular-nums focus:outline-none focus:border-[#0B33A6]"
              />
            </div>
          </div>

          {!isInlineScope && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  Bold Card Headline (optional)
                </label>
                <input
                  type="text"
                  maxLength={180}
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="Short bold lead statement shown on the segment card..."
                  className="w-full h-[42px] px-3.5 rounded-none bg-[#F8FAFC] border border-[#CBD6EA] text-sm text-[#0F172A] focus:outline-none focus:border-[#0B33A6]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  Supporting Subtext / Description (optional)
                </label>
                <textarea
                  rows={2}
                  maxLength={260}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Description displayed on the segment card and page header..."
                  className="w-full p-3 rounded-none bg-[#F8FAFC] border border-[#CBD6EA] text-sm text-[#0F172A] focus:outline-none focus:border-[#0B33A6] resize-none"
                />
              </div>
            </>
          )}

          {allowLayoutChoice && (
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">
                Segment View Layout
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {LAYOUT_OPTIONS.map((opt) => {
                  const selected = layout === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLayout(opt.id)}
                      className={`p-2.5 rounded-none border text-left transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#EEF3FC] border-[#0B33A6]'
                          : 'bg-[#F8FAFC] border-[#CBD6EA] hover:border-[#0B33A6]'
                      }`}
                    >
                      <p
                        className={`text-xs font-semibold ${
                          selected ? 'text-[#0B33A6]' : 'text-[#0F172A]'
                        }`}
                      >
                        {opt.label}
                      </p>
                      <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug">{opt.hint}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#334155] mb-2">Accent Color</label>
            <div className="grid grid-cols-3 gap-2">
              {SEGMENT_SWATCHES.map((swatch) => {
                const selected = accentTone === swatch.tone;
                return (
                  <button
                    key={swatch.tone}
                    type="button"
                    onClick={() => setAccentTone(swatch.tone)}
                    className={`flex items-center gap-2 px-2.5 h-[36px] rounded-none text-xs font-medium transition-all cursor-pointer border ${
                      selected
                        ? 'bg-[#EEF3FC] border-[#0B33A6] text-[#0B33A6]'
                        : 'bg-[#F8FAFC] border-[#CBD6EA] text-[#475569] hover:border-[#0B33A6]'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-none shrink-0 border border-black/15"
                      style={{ background: swatch.gradient }}
                    />
                    <span className="truncate">{swatch.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2.5">
            <div>
              {editingSegment && !confirmDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 h-[38px] rounded-none bg-rose-50 hover:bg-rose-100 border border-rose-200 text-xs font-medium text-rose-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              )}
              {editingSegment && confirmDelete && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleDelete()}
                    className="px-3.5 h-[36px] rounded-none bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-3 h-[36px] rounded-none bg-[#F1F5F9] text-xs text-[#334155] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="h-[40px] px-4 rounded-none bg-white border border-[#CBD6EA] text-xs font-medium text-[#334155] hover:border-[#0B33A6] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-[40px] px-5 rounded-none bg-[#0B33A6] hover:bg-[#082680] text-sm font-medium text-white transition-colors cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Saving...' : editingSegment ? 'Save Segment' : 'Add Segment'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

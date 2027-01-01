import React, { useEffect, useRef } from 'react';
import { Download, Printer, X } from 'lucide-react';

interface CvPreviewModalProps {
  open: boolean;
  onClose: () => void;
}

export function CvPreviewModal({ open, onClose }: CvPreviewModalProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handlePrint = () => {
    const win = iframeRef.current?.contentWindow;
    if (win) {
      win.focus();
      win.print();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#0F172A]/88 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="CV Preview"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-[#0F172A] border-b border-white/12 text-white shrink-0">
        <div className="min-w-0">
          <p className="font-display text-sm font-bold tracking-tight truncate">
            Ahnaf Mahmud Hasan — A4 CV
          </p>
          <p className="hidden sm:block text-[11px] text-slate-300">
            Print settings: Save as PDF · Paper A4 · Margins None · Background graphics On
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href="/cv.html"
            download="Ahnaf-Mahmud-Hasan-CV.html"
            className="h-[36px] px-3.5 rounded-none border border-white/20 bg-white/8 hover:bg-white/16 text-xs font-medium text-white inline-flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Download</span>
          </a>
          <button
            type="button"
            onClick={handlePrint}
            className="h-[36px] px-4 rounded-none bg-white hover:bg-[#EEF3FC] text-[#0B33A6] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / Save as A4 PDF</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close CV preview"
            className="w-[36px] h-[36px] rounded-none border border-white/20 bg-white/8 hover:bg-white/16 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 w-full bg-[#DCE3EE]">
        <iframe
          ref={iframeRef}
          src="/cv.html?embed=1"
          title="Ahnaf Mahmud Hasan A4 CV"
          className="w-full h-full border-0 block"
        />
      </div>
    </div>
  );
}

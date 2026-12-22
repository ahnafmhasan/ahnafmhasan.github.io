import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Edit3, Film, Image as ImageIcon, Maximize2, X } from 'lucide-react';
import { PortfolioCard } from '../types/portfolio';

export interface ShowcaseMediaItem {
  url: string;
  kind: 'image' | 'video-embed' | 'video-direct';
  embedUrl?: string;
  thumbnailUrl?: string;
}

export function isDirectVideoUrl(url: string): boolean {
  const clean = url.trim().toLowerCase().split('?')[0];
  if (!clean) return false;
  if (clean.includes('/video/upload/')) return true;
  return (
    clean.endsWith('.mp4') ||
    clean.endsWith('.webm') ||
    clean.endsWith('.mov') ||
    clean.endsWith('.m4v') ||
    clean.endsWith('.ogg')
  );
}

function extractYouTubeVideoId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      return parsed.pathname.split('/').filter(Boolean)[0] || null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (parsed.pathname.startsWith('/embed/')) {
        return parsed.pathname.split('/')[2] || null;
      }
      if (parsed.pathname.startsWith('/shorts/')) {
        return parsed.pathname.split('/')[2] || null;
      }
      return parsed.searchParams.get('v');
    }
  } catch {
    return null;
  }
  return null;
}

export function getEmbedVideoUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const ytId = extractYouTubeVideoId(trimmed);
  if (ytId) {
    return `https://www.youtube.com/embed/${encodeURIComponent(ytId)}`;
  }
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const parts = parsed.pathname.split('/').filter(Boolean);
      const id = parts[parts.length - 1];
      if (id && /^\d+$/.test(id)) {
        return `https://player.vimeo.com/video/${id}`;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function getYouTubeThumbnailUrl(rawUrl: string): string | undefined {
  const ytId = extractYouTubeVideoId(rawUrl);
  return ytId ? `https://img.youtube.com/vi/${encodeURIComponent(ytId)}/hqdefault.jpg` : undefined;
}

export function classifyMediaUrl(rawUrl: string): ShowcaseMediaItem {
  const trimmed = rawUrl.trim();
  const embed = getEmbedVideoUrl(trimmed);
  if (embed) {
    return {
      url: trimmed,
      kind: 'video-embed',
      embedUrl: embed,
      thumbnailUrl: getYouTubeThumbnailUrl(trimmed),
    };
  }
  if (isDirectVideoUrl(trimmed)) {
    return { url: trimmed, kind: 'video-direct' };
  }
  return { url: trimmed, kind: 'image' };
}

export function buildShowcasePlaylist(entry: PortfolioCard): ShowcaseMediaItem[] {
  const list: ShowcaseMediaItem[] = [];
  const seen = new Set<string>();

  const pushUnique = (raw: string) => {
    const clean = raw.trim();
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    list.push(classifyMediaUrl(clean));
  };

  if (entry.imageUrl) pushUnique(entry.imageUrl);
  if (Array.isArray(entry.galleryImages)) {
    for (const item of entry.galleryImages) {
      pushUnique(item);
    }
  }

  // Also include secondary externalUrl if it is a playable video link (YouTube / Vimeo / direct MP4)
  if (entry.externalUrl) {
    const sec = classifyMediaUrl(entry.externalUrl);
    if (sec.kind !== 'image' && !seen.has(sec.url)) {
      seen.add(sec.url);
      list.push(sec);
    }
  }

  return list;
}

export function ShowcaseMediaFrame({
  entry,
  isOwner,
  onEditMedia,
}: {
  entry: PortfolioCard;
  isOwner: boolean;
  onEditMedia: () => void;
}) {
  const mediaItems = useMemo(() => buildShowcasePlaylist(entry), [entry]);
  const [mediaIndex, setMediaIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setMediaIndex(0);
    setZoomOpen(false);
    setFailedUrls({});
  }, [entry.id]);

  useEffect(() => {
    if (mediaItems.length === 0) {
      setMediaIndex(0);
    } else if (mediaIndex >= mediaItems.length) {
      setMediaIndex(mediaItems.length - 1);
    }
  }, [mediaItems.length, mediaIndex]);

  useEffect(() => {
    if (!zoomOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setZoomOpen(false);
      } else if (e.key === 'ArrowRight' && mediaItems.length > 1) {
        e.preventDefault();
        setMediaIndex((prev) => (prev + 1) % mediaItems.length);
      } else if (e.key === 'ArrowLeft' && mediaItems.length > 1) {
        e.preventDefault();
        setMediaIndex((prev) => (prev - 1 + mediaItems.length) % mediaItems.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [zoomOpen, mediaItems.length]);

  const activeItem = mediaItems[mediaIndex] || null;
  const activeFailed = activeItem ? Boolean(failedUrls[activeItem.url]) : false;

  const handlePrev = () => {
    if (mediaItems.length <= 1) return;
    setMediaIndex((prev) => (prev - 1 + mediaItems.length) % mediaItems.length);
  };

  const handleNext = () => {
    if (mediaItems.length <= 1) return;
    setMediaIndex((prev) => (prev + 1) % mediaItems.length);
  };

  return (
    <div className="space-y-3">
      <div className="group/frame relative w-full aspect-[16/9] min-h-[250px] sm:min-h-[380px] max-h-[520px] rounded-none border border-[#DCE3EE] bg-[#F8FAFC] overflow-hidden">
        {mediaItems.length > 1 && activeItem && (
          <div className="absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 h-[30px] px-2.5 bg-white/92 backdrop-blur-sm border border-[#CBD6EA] text-[11px] font-medium text-[#0F172A] tabular-nums shadow-sm">
            {activeItem.kind === 'image' ? (
              <ImageIcon className="w-3.5 h-3.5 text-[var(--min-primary)]" />
            ) : (
              <Film className="w-3.5 h-3.5 text-[var(--min-primary)]" />
            )}
            <span>
              {String(mediaIndex + 1).padStart(2, '0')} /{' '}
              {String(mediaItems.length).padStart(2, '0')}
            </span>
            <span className="text-[#64748B]">
              · {activeItem.kind === 'image' ? 'Photo' : 'Video'}
            </span>
          </div>
        )}

        {mediaItems.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous media"
              className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-none bg-white/88 hover:bg-white border border-[#CBD6EA] hover:border-[var(--min-primary)] text-[var(--min-heading)] inline-flex items-center justify-center shadow-sm transition-all cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next media"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-none bg-white/88 hover:bg-white border border-[#CBD6EA] hover:border-[var(--min-primary)] text-[var(--min-heading)] inline-flex items-center justify-center shadow-sm transition-all cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}

        {activeItem && activeItem.kind === 'video-embed' && activeItem.embedUrl ? (
          <iframe
            src={activeItem.embedUrl}
            title={`${entry.title} video ${mediaIndex + 1}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full border-0 bg-[#060F2E]"
          />
        ) : activeItem && activeItem.kind === 'video-direct' ? (
          <video
            src={activeItem.url}
            controls
            playsInline
            preload="metadata"
            className="w-full h-full object-contain bg-[#060F2E]"
          />
        ) : activeItem && !activeFailed ? (
          <div className="relative w-full h-full">
            <img
              src={activeItem.url.startsWith('/') ? encodeURI(activeItem.url) : activeItem.url}
              alt={`${entry.title} — media ${mediaIndex + 1}`}
              referrerPolicy="no-referrer"
              onClick={() => setZoomOpen(true)}
              onError={() =>
                setFailedUrls((prev) => ({
                  ...prev,
                  [activeItem.url]: true,
                }))
              }
              className="w-full h-full object-cover cursor-zoom-in"
            />
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Open full-size preview"
              title="Open full-size preview"
              className="absolute bottom-3 right-3 z-20 w-9 h-9 rounded-none bg-white/90 hover:bg-white border border-[#CBD6EA] hover:border-[var(--min-primary)] text-[var(--min-heading)] inline-flex items-center justify-center shadow-sm opacity-90 sm:opacity-0 sm:group-hover/frame:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-center p-6 bg-[var(--min-soft-bg)]">
            <div className="w-14 h-14 rounded-none bg-white/60 backdrop-blur-[2px] border border-[var(--min-soft-border)] flex items-center justify-center text-[var(--min-primary)] mb-3">
              <ImageIcon className="w-6 h-6" />
            </div>
            <p className="text-sm sm:text-base font-medium text-[var(--min-heading)]">
              {entry.title}
            </p>
            <p className="text-xs text-[#64748B] mt-1">Image or video showcase slot ready</p>
            {isOwner && (
              <button
                type="button"
                onClick={onEditMedia}
                className="mt-4 h-[36px] px-4 rounded-none bg-white/55 hover:bg-white/80 backdrop-blur-[2px] border border-[var(--min-soft-border)] hover:border-[var(--min-primary)] text-xs font-medium text-[var(--min-primary)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Add Image / Video</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Clickable multi-media thumbnail & video selector strip */}
      {mediaItems.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {mediaItems.map((item, idx) => {
            const active = idx === mediaIndex;
            const thumbSrc =
              item.kind === 'image' ? item.url : item.thumbnailUrl || '';
            const thumbFailed = Boolean(failedUrls[thumbSrc || item.url]);
            return (
              <button
                key={`${item.url}-${idx}`}
                type="button"
                onClick={() => setMediaIndex(idx)}
                aria-label={`View media ${idx + 1} (${item.kind === 'image' ? 'Photo' : 'Video'})`}
                className={`relative w-20 h-14 rounded-none border overflow-hidden transition-all cursor-pointer shrink-0 ${
                  active
                    ? 'border-[var(--min-primary)] ring-2 ring-[var(--min-primary)]/25'
                    : 'border-[#CFD8E6] opacity-75 hover:opacity-100 hover:border-[var(--min-primary)]'
                }`}
              >
                {item.kind === 'image' && thumbSrc && !thumbFailed ? (
                  <img
                    src={thumbSrc.startsWith('/') ? encodeURI(thumbSrc) : thumbSrc}
                    alt={`${entry.title} thumbnail ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedUrls((prev) => ({
                        ...prev,
                        [thumbSrc]: true,
                      }))
                    }
                    className="w-full h-full object-cover"
                  />
                ) : item.kind === 'video-embed' && thumbSrc && !thumbFailed ? (
                  <div className="relative w-full h-full bg-[#0F172A]">
                    <img
                      src={thumbSrc}
                      alt={`${entry.title} video thumbnail ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedUrls((prev) => ({
                          ...prev,
                          [thumbSrc]: true,
                        }))
                      }
                      className="w-full h-full object-cover opacity-80"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                      <Film className="w-4 h-4 text-white drop-shadow" />
                    </span>
                  </div>
                ) : (
                  <div className="w-full h-full bg-[#0F172A] text-white flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium">
                    <Film className="w-4 h-4 text-sky-300" />
                    <span>{item.kind === 'image' ? `#${idx + 1}` : 'Video'}</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Fullscreen Media Lightbox */}
      {zoomOpen && activeItem && (
        <div
          data-media-lightbox="true"
          className="fixed inset-0 z-[80] bg-[#060913]/94 backdrop-blur-md flex flex-col items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={`${entry.title} media viewer`}
          onClick={() => setZoomOpen(false)}
        >
          <div className="fixed top-4 right-4 sm:top-6 sm:right-6 z-20 flex items-center gap-2.5">
            {mediaItems.length > 1 && (
              <span className="px-3 py-1.5 rounded-none bg-white/10 border border-white/20 text-xs text-white/90 tabular-nums">
                {String(mediaIndex + 1).padStart(2, '0')} / {String(mediaItems.length).padStart(2, '0')}
              </span>
            )}
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Close full-size media viewer"
              className="w-10 h-10 rounded-none bg-white/14 hover:bg-white/24 border border-white/24 inline-flex items-center justify-center text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {mediaItems.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrev();
                }}
                aria-label="Previous media"
                className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-none bg-white/12 hover:bg-white/24 border border-white/24 inline-flex items-center justify-center text-white cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNext();
                }}
                aria-label="Next media"
                className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-none bg-white/12 hover:bg-white/24 border border-white/24 inline-flex items-center justify-center text-white cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div
            className="w-full max-w-5xl max-h-[84dvh] flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {activeItem.kind === 'video-embed' && activeItem.embedUrl ? (
              <div className="w-full aspect-[16/9] max-h-[82dvh] bg-black border border-white/15">
                <iframe
                  src={activeItem.embedUrl}
                  title={`${entry.title} video ${mediaIndex + 1}`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              </div>
            ) : activeItem.kind === 'video-direct' ? (
              <video
                src={activeItem.url}
                controls
                playsInline
                autoPlay
                className="max-w-full max-h-[84dvh] object-contain bg-black"
              />
            ) : (
              <img
                src={activeItem.url.startsWith('/') ? encodeURI(activeItem.url) : activeItem.url}
                alt={`${entry.title} — media ${mediaIndex + 1}`}
                referrerPolicy="no-referrer"
                className="max-w-[92vw] max-h-[84dvh] object-contain shadow-2xl select-none"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}


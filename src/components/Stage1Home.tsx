import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  FileText,
  Link2,
  Linkedin,
  LogOut,
  Mail,
  Menu,
  RotateCcw,
  Settings2,
  Upload,
  X,
} from 'lucide-react';
import { HOME_NAV_ITEMS, SOCIAL_LINKS } from '../data/seedData';
import { usePortfolio } from '../context/PortfolioContext';
import { DeckId, HubId } from '../types/portfolio';
import { EditablePageSubtext } from './EditablePageSubtext';
import { MinimalMotionBackdrop } from './MinimalMotionBackdrop';
import { WinterSkatersPreview } from './WinterSkatersPreview';

interface Stage1HomeProps {
  darkraiOfficialPreviewUrl: string | null;
  onUploadDarkraiPreview: (file: File) => void;
  onReplayIntro: () => void;
  onOpenPortfolio: () => void;
  onOpenHub: (hubId: HubId) => void;
  onOpenDeck: (deckId: DeckId) => void;
  onOpenContact: () => void;
  onOpenCv: () => void;
  onOpenCloudinarySettings: () => void;
  onOpenProfileLinks: () => void;
  onNotify: (message: string) => void;
}

export function PokeballBrandIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9.25" stroke="currentColor" strokeWidth="1.75" />
      <path d="M2.9 12H8.6M15.4 12H21.1" stroke="currentColor" strokeWidth="1.75" />
      <circle cx="12" cy="12" r="2.75" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  );
}

export function BehanceIcon({ className = 'w-[17px] h-[17px]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3.5 7.5H8.2C9.8 7.5 10.8 8.3 10.8 9.6C10.8 10.5 10.3 11.2 9.4 11.5C10.5 11.8 11.2 12.6 11.2 13.8C11.2 15.3 10.1 16.5 8.2 16.5H3.5V7.5Z"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      <path d="M3.5 11.8H8.3" stroke="currentColor" strokeWidth="1.65" />
      <path d="M14.7 8.4H19.3" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
      <path
        d="M20.3 14.9C19.6 15.9 18.5 16.5 17.2 16.5C15.1 16.5 13.7 15.1 13.7 13.2C13.7 11.3 15.1 9.9 17.1 9.9C19.1 9.9 20.5 11.3 20.5 13.2H13.9"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function GrabCadIcon({ className = 'w-[17px] h-[17px]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3.2L19.6 7.6V16.4L12 20.8L4.4 16.4V7.6L12 3.2Z"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      <path
        d="M12 12L19.4 7.7M12 12L4.6 7.7M12 12V20.6"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Stage1Home({
  darkraiOfficialPreviewUrl,
  onUploadDarkraiPreview,
  onReplayIntro,
  onOpenPortfolio,
  onOpenHub,
  onOpenDeck,
  onOpenContact,
  onOpenCv,
  onOpenCloudinarySettings,
  onOpenProfileLinks,
  onNotify,
}: Stage1HomeProps) {
  const { isOwner, user, profileLinks, signInAsOwner, signOutOwner } = usePortfolio();
  const [menuOpen, setMenuOpen] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [spriteMissing, setSpriteMissing] = useState(false);

  // Spotlight hover state for footer quick-jump nav and social icon group
  const [hoveredNavId, setHoveredNavId] = useState<string | null>(null);
  const [hoveredSocialId, setHoveredSocialId] = useState<string | null>(null);

  const menuRef = useRef<HTMLDivElement | null>(null);
  const spriteInputRef = useRef<HTMLInputElement | null>(null);

  const expectedSpritePath = '/assets/sprites/darkrai-official.png';
  const activeSpriteUrl = darkraiOfficialPreviewUrl || expectedSpritePath;
  const showEmptySpriteSlot = !darkraiOfficialPreviewUrl && spriteMissing;

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    if (menuOpen) {
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('keydown', handleEsc);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  const handlePokeballOwnerLogin = async () => {
    if (authBusy) return;
    if (isOwner) {
      onNotify('Owner Admin is active');
      return;
    }
    setAuthBusy(true);
    try {
      const result = await signInAsOwner();
      onNotify(result.message);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleOwnerSignOut = async () => {
    await signOutOwner();
    onNotify('Signed out of Owner Admin');
    setMenuOpen(false);
  };

  const handleSpriteFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setSpriteMissing(false);
    onUploadDarkraiPreview(file);
    event.target.value = '';
  };

  return (
    <div className="relative min-h-[100dvh] w-full flex flex-col justify-between overflow-x-clip bg-[#F5F7FA] text-[#0F172A]">
      {/* Architectural Gray Watermark */}
      <div
        className="pointer-events-none fixed inset-0 z-0 flex items-start justify-center overflow-hidden select-none pt-14 sm:pt-10"
        aria-hidden="true"
      >
        <span
          className="font-sans font-bold tracking-[-0.045em] leading-[0.88] text-[#E6EAEF] whitespace-nowrap"
          style={{ fontSize: 'clamp(7rem, 24vw, 23rem)' }}
        >
          ahnaf
        </span>
      </div>

      {/* Floating Minimal Bubbles & Rings Motion Layer */}
      <MinimalMotionBackdrop tone="slate" density={21} />

      {/* Winter Ice Skaters Preview along bottom edge */}
      <WinterSkatersPreview />

      {/* Hidden input for local Darkrai sprite preview */}
      <input
        ref={spriteInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleSpriteFileChange}
      />

      {/* Stage 1 Main Container */}
      <div className="relative z-10 flex flex-col justify-between min-h-[100dvh] max-w-[1160px] w-full mx-auto px-5 sm:px-8 pt-6 sm:pt-8 pb-14 sm:pb-16">
        {/* Header */}
        <header className="flex items-center justify-between gap-4 pb-5 border-b border-[#DCE3EE]">
          <div className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none text-[#0F2C8A]">
            <button
              type="button"
              onClick={() => void handlePokeballOwnerLogin()}
              disabled={authBusy}
              aria-label="Ahnaf"
              className="inline-flex items-center justify-center p-0 m-0 bg-transparent border-0 text-current focus:outline-none cursor-default"
            >
              <PokeballBrandIcon className="w-5 h-5 text-[#0B33A6]" />
            </button>
            <span className="font-display text-lg font-bold tracking-tight">Ahnaf</span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0" ref={menuRef}>
            <button
              type="button"
              onClick={onOpenContact}
              className="h-[42px] px-5 rounded-none bg-[#0B33A6] hover:bg-[#082680] hover:scale-[1.06] hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(11,51,166,0.2)] text-sm font-medium text-white transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#0B33A6]"
            >
              Contact
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="Open menu"
                aria-expanded={menuOpen}
                className="w-[42px] h-[42px] rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[#0B33A6] hover:scale-[1.06] hover:-translate-y-0.5 inline-flex items-center justify-center text-[#0F2C8A] transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0B33A6]"
              >
                {menuOpen ? <X className="w-[18px] h-[18px]" /> : <Menu className="w-[18px] h-[18px]" />}
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2.5 w-[248px] sm:w-[264px] rounded-none bg-white/92 backdrop-blur-md border border-[#CBD6EA] shadow-xl p-2 z-40">
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onReplayIntro();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-none text-xs font-medium text-[#334155] hover:text-[#0B33A6] hover:bg-[#EEF3FC] transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4 opacity-80" />
                      <span>Replay Opening Intro</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenCv();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-none text-xs font-medium text-[#334155] hover:text-[#0B33A6] hover:bg-[#EEF3FC] transition-colors cursor-pointer"
                    >
                      <FileText className="w-4 h-4 opacity-80" />
                      <span>View / Print CV (A4 PDF)</span>
                    </button>

                    {isOwner && (
                      <div className="pt-2 mt-2 border-t border-[#E2E8F0] space-y-1">
                        <div className="px-3 py-1.5 flex items-center justify-between text-[11px] text-[#0B33A6]">
                          <span className="truncate">Owner: {user?.email}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onOpenProfileLinks();
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-none text-xs font-medium text-[#334155] hover:text-[#0B33A6] hover:bg-[#EEF3FC] transition-colors cursor-pointer"
                        >
                          <Link2 className="w-4 h-4 opacity-80" />
                          <span>Behance &amp; GrabCAD Links</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onOpenCloudinarySettings();
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-none text-xs font-medium text-[#334155] hover:text-[#0B33A6] hover:bg-[#EEF3FC] transition-colors cursor-pointer"
                        >
                          <Settings2 className="w-4 h-4 opacity-80" />
                          <span>Cloudinary Upload Settings</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleOwnerSignOut}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-none text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Sign Out Owner</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Center Hero Split */}
        <main className="my-auto py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-[1.12fr_0.88fr] items-center gap-12 lg:gap-10">
          {/* Left Column: Title, Subtitle, Bio, CTAs */}
          <div className="max-w-[560px]">
            <h1
              className="font-sans font-semibold text-[#0B33A6] tracking-[-0.028em] leading-[1.03] mb-4"
              style={{
                fontSize: 'clamp(2.65rem, 5.4vw, 4.5rem)',
                textWrap: 'balance',
              }}
            >
              Ahnaf Mahmud
              <br />
              Hasan
            </h1>

            <div className="mb-4">
              <EditablePageSubtext
                pageKey="home-tagline"
                defaultText="Mechanical Engineering Student at BUET · CSWP · CAD · Robotics · Literature · History · Philosophy"
                className="text-[15px] sm:text-[16.5px] font-medium leading-relaxed text-[#0F2C8A]"
                onNotify={onNotify}
                label="Home Tagline"
              />
            </div>

            <div className="max-w-[54ch] mb-8">
              <EditablePageSubtext
                pageKey="home-bio"
                defaultText="Explore my interactive website to check out my personal projects, credentials, interests, hobbies and favorite media. Also check out my digital illustrations and designs, and also CAD models."
                className="text-sm sm:text-[14.5px] leading-[1.68] text-[#475569]"
                onNotify={onNotify}
                label="Home Bio Subtext"
              />
            </div>

            {/* Primary CTA */}
            <div className="flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onOpenPortfolio}
                className="group inline-flex items-center gap-3 h-[52px] px-7 rounded-none bg-[#0B33A6] hover:bg-[#082680] hover:scale-[1.07] hover:-translate-y-0.5 text-white font-sans font-medium text-[15px] active:scale-[0.99] transition-all duration-200 cursor-pointer shadow-[0_12px_28px_rgba(11,51,166,0.22)] hover:shadow-[0_18px_36px_rgba(11,51,166,0.3)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#0B33A6]"
              >
                <span>Explore Portfolio</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1.5" />
              </button>
            </div>
          </div>

          {/* Right Column: Grounded Floating Darkrai + Soft Shadow */}
          <div className="flex flex-col items-center justify-center">
            <div className="relative flex flex-col items-center justify-center w-full max-w-[356px] rounded-none bg-white/58 backdrop-blur-[3px] border border-[#D4DFEE] p-7 sm:p-8 shadow-[0_18px_40px_rgba(11,51,166,0.08)]">
              <div className="absolute top-0 inset-x-0 h-[3px] bg-[#0B33A6]" />
              <div className="animate-float-grounded relative w-[235px] h-[235px] sm:w-[270px] sm:h-[270px] flex items-center justify-center">
                {!showEmptySpriteSlot ? (
                  <img
                    key={activeSpriteUrl}
                    src={activeSpriteUrl}
                    alt="Darkrai Official Art"
                    referrerPolicy="no-referrer"
                    onError={() => setSpriteMissing(true)}
                    className="max-w-full max-h-full object-contain select-none drop-shadow-[0_14px_24px_rgba(15,23,42,0.2)]"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => spriteInputRef.current?.click()}
                    className="group w-[220px] h-[220px] rounded-none bg-[#F8FAFC]/65 hover:bg-[#EEF3FC]/80 border border-dashed border-[#CBD6EA] hover:border-[#0B33A6] flex flex-col items-center justify-center p-5 text-center transition-all cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-none bg-white/60 border border-[#D0DCF2] flex items-center justify-center mb-3 text-[#0B33A6] group-hover:scale-105 transition-transform">
                      <Upload className="w-5 h-5" />
                    </div>
                    <p className="font-sans text-sm font-semibold text-[#0F2C8A]">
                      Darkrai Official Art
                    </p>
                    <p className="text-[11px] text-[#64748B] mt-1.5 leading-relaxed">
                      Click to preview a PNG
                    </p>
                  </button>
                )}
              </div>

              <div
                className="animate-shadow-pulse -mt-1 h-3 w-36 rounded-full bg-[#0F172A]/18 blur-sm pointer-events-none"
                aria-hidden="true"
              />
            </div>
          </div>
        </main>

        {/* Footer with Spotlight Motion */}
        <footer className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pt-4 border-t border-[#DCE3EE]">
          <nav
            aria-label="Quick jump to portfolio sections"
            onMouseLeave={() => setHoveredNavId(null)}
            className="flex flex-wrap items-center gap-2 max-w-full"
          >
            {HOME_NAV_ITEMS.map((item) => {
              const isFocused = hoveredNavId === item.id;
              const isReceded = hoveredNavId !== null && !isFocused;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setHoveredNavId(item.id)}
                  onMouseLeave={() => setHoveredNavId((prev) => (prev === item.id ? null : prev))}
                  onFocus={() => setHoveredNavId(item.id)}
                  onBlur={() => setHoveredNavId((prev) => (prev === item.id ? null : prev))}
                  onClick={() => {
                    if (item.target.kind === 'hub') onOpenHub(item.target.hubId);
                    else onOpenDeck(item.target.deckId);
                  }}
                  className={`h-[38px] px-4 rounded-none border text-xs font-medium transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#0B33A6] ${
                    isFocused
                      ? 'relative z-20 scale-[1.09] -translate-y-0.5 bg-[#0B33A6] border-[#0B33A6] text-white shadow-[0_10px_22px_rgba(11,51,166,0.24)]'
                      : isReceded
                        ? 'opacity-25 scale-[0.93] bg-white/45 backdrop-blur-[2px] border-[#CFD8E6] text-[#0F2C8A]'
                        : 'bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border-[#CFD8E6] text-[#0F2C8A]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div
            onMouseLeave={() => setHoveredSocialId(null)}
            className="flex items-center gap-2.5 shrink-0"
          >
            {[
              {
                id: 'linkedin',
                label: 'LinkedIn',
                href: SOCIAL_LINKS.linkedin,
                icon: <Linkedin className="w-[17px] h-[17px]" />,
              },
              {
                id: 'credly',
                label: 'Credly',
                href: SOCIAL_LINKS.credly,
                icon: <Award className="w-[17px] h-[17px]" />,
              },
              {
                id: 'behance',
                label: profileLinks.behance ? 'Behance' : 'Add Behance Profile',
                href: profileLinks.behance || null,
                onClick: profileLinks.behance ? undefined : onOpenProfileLinks,
                icon: <BehanceIcon className="w-[18px] h-[18px]" />,
              },
              {
                id: 'grabcad',
                label: profileLinks.grabcad ? 'GrabCAD' : 'Add GrabCAD Profile',
                href: profileLinks.grabcad || null,
                onClick: profileLinks.grabcad ? undefined : onOpenProfileLinks,
                icon: <GrabCadIcon className="w-[17px] h-[17px]" />,
              },
              {
                id: 'contact',
                label: 'Contact',
                href: null,
                onClick: onOpenContact,
                icon: <Mail className="w-[17px] h-[17px]" />,
              },
            ].map((soc) => {
              const isFocused = hoveredSocialId === soc.id;
              const isReceded = hoveredSocialId !== null && !isFocused;
              const classes = `w-[38px] h-[38px] rounded-none border inline-flex items-center justify-center transition-all duration-200 cursor-pointer ${
                isFocused
                  ? 'relative z-20 scale-[1.18] -translate-y-0.5 bg-[#0B33A6] border-[#0B33A6] text-white shadow-[0_10px_22px_rgba(11,51,166,0.24)]'
                  : isReceded
                    ? 'opacity-25 scale-[0.88] bg-white/45 backdrop-blur-[2px] border-[#CFD8E6] text-[#0F2C8A]'
                    : 'bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border-[#CFD8E6] text-[#0F2C8A]'
              }`;

              if (soc.href) {
                return (
                  <a
                    key={soc.id}
                    href={soc.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={soc.label}
                    title={soc.label}
                    onMouseEnter={() => setHoveredSocialId(soc.id)}
                    onMouseLeave={() => setHoveredSocialId((prev) => (prev === soc.id ? null : prev))}
                    onFocus={() => setHoveredSocialId(soc.id)}
                    onBlur={() => setHoveredSocialId((prev) => (prev === soc.id ? null : prev))}
                    className={classes}
                  >
                    {soc.icon}
                  </a>
                );
              }

              return (
                <button
                  key={soc.id}
                  type="button"
                  onClick={soc.onClick}
                  aria-label={soc.label}
                  title={soc.label}
                  onMouseEnter={() => setHoveredSocialId(soc.id)}
                  onMouseLeave={() => setHoveredSocialId((prev) => (prev === soc.id ? null : prev))}
                  onFocus={() => setHoveredSocialId(soc.id)}
                  onBlur={() => setHoveredSocialId((prev) => (prev === soc.id ? null : prev))}
                  className={classes}
                >
                  {soc.icon}
                </button>
              );
            })}
          </div>
        </footer>
      </div>
    </div>
  );
}

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CloudinarySettingsModal } from './components/CloudinarySettingsModal';
import { CvPreviewModal } from './components/CvPreviewModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProfileLinksModal } from './components/ProfileLinksModal';
import { Stage0Intro } from './components/Stage0Intro';
import { Stage1Home } from './components/Stage1Home';
import { Stage2Hub } from './components/Stage2Hub';
import { Stage3CardDeck } from './components/Stage3CardDeck';
import { StageCertificatesGallery } from './components/StageCertificatesGallery';
import { StageCustomSegment } from './components/StageCustomSegment';
import { StageDesignsGallery } from './components/StageDesignsGallery';
import { StageEducationTimeline } from './components/StageEducationTimeline';
import { StageExperienceTimeline } from './components/StageExperienceTimeline';
import { StageFavoriteMedia } from './components/StageFavoriteMedia';
import { StagePhotographyGallery } from './components/StagePhotographyGallery';
import { StagePortfolioMap } from './components/StagePortfolioMap';
import { StagePortfolioMinimal } from './components/StagePortfolioMinimal';
import { StageRoboticsShowcase } from './components/StageRoboticsShowcase';
import { StageSkills } from './components/StageSkills';
import { TrainerCardModal } from './components/TrainerCardModal';
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext';
import { HUB_CONFIGS } from './data/seedData';
import { DeckId, DeckSectionFilter, HubId, StageType } from './types/portfolio';

const INTRO_SESSION_KEY = 'ahnaf_portfolio_intro_seen_v1';
const PORTFOLIO_LAYOUT_KEY = 'ahnaf_portfolio_layout_v2';

function scrollToPageTop() {
  try {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  } catch {
    window.scrollTo(0, 0);
  }
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
  if (document.scrollingElement) {
    document.scrollingElement.scrollTop = 0;
  }
  const rootEl = document.getElementById('root');
  if (rootEl) {
    rootEl.scrollTop = 0;
  }
}

type CustomSegmentReturn =
  | { kind: 'portfolio' }
  | { kind: 'hub'; hubId: HubId }
  | { kind: 'deck'; deckId: DeckId; sectionFilter?: DeckSectionFilter };

function PortfolioShell() {
  const { customSegments } = usePortfolio();
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    try {
      return !sessionStorage.getItem(INTRO_SESSION_KEY);
    } catch {
      return true;
    }
  });

  // Strict Stage Isolation: only one stage mounts at any moment
  const [stage, setStage] = useState<StageType>('home');
  const [activeHub, setActiveHub] = useState<HubId>('credentials-skills');
  const [activeDeck, setActiveDeck] = useState<DeckId>('badge-gym');
  const [activeDeckFilter, setActiveDeckFilter] = useState<DeckSectionFilter | null>(null);
  const [activeCustomSegmentId, setActiveCustomSegmentId] = useState<string | null>(null);
  const [customSegmentReturn, setCustomSegmentReturn] = useState<CustomSegmentReturn>({
    kind: 'portfolio',
  });
  const [darkraiOfficialPreviewUrl, setDarkraiOfficialPreviewUrl] = useState<string | null>(null);
  const [portfolioLayout, setPortfolioLayout] = useState<'grid' | 'map'>(() => {
    try {
      const saved = localStorage.getItem(PORTFOLIO_LAYOUT_KEY);
      return saved === 'grid' ? 'grid' : 'map';
    } catch {
      return 'map';
    }
  });

  const [contactOpen, setContactOpen] = useState(false);
  const [cvOpen, setCvOpen] = useState(false);
  const [cloudinaryModalOpen, setCloudinaryModalOpen] = useState(false);
  const [profileLinksModalOpen, setProfileLinksModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const activeCustomSegment = activeCustomSegmentId
    ? customSegments.find((s) => s.id === activeCustomSegmentId) ?? null
    : null;

  // Guaranteed scroll-to-top on every page/stage transition
  useLayoutEffect(() => {
    scrollToPageTop();
    const raf1 = window.requestAnimationFrame(() => {
      scrollToPageTop();
      window.requestAnimationFrame(() => {
        scrollToPageTop();
      });
    });
    return () => window.cancelAnimationFrame(raf1);
  }, [stage, activeHub, activeDeck, activeDeckFilter, activeCustomSegmentId, portfolioLayout]);

  const notify = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleIntroComplete = useCallback(() => {
    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // Ignore private browsing sessionStorage restrictions
    }
    setShowIntro(false);
  }, []);

  const handleReplayIntro = useCallback(() => {
    scrollToPageTop();
    setStage('home');
    setShowIntro(true);
  }, []);

  const handleUploadDarkraiPreview = useCallback(
    (file: File) => {
      const objectUrl = URL.createObjectURL(file);
      setDarkraiOfficialPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return objectUrl;
      });
      notify('Darkrai Official Art loaded');
    },
    [notify]
  );

  const handleOpenPortfolio = useCallback(() => {
    scrollToPageTop();
    setPortfolioLayout('map');
    try {
      localStorage.setItem(PORTFOLIO_LAYOUT_KEY, 'map');
    } catch {
      // Ignore storage write errors
    }
    setStage('portfolio');
  }, []);

  const handleOpenPortfolioMap = useCallback(() => {
    scrollToPageTop();
    setPortfolioLayout('map');
    try {
      localStorage.setItem(PORTFOLIO_LAYOUT_KEY, 'map');
    } catch {
      // Ignore storage write errors
    }
    setStage('portfolio');
  }, []);

  const handleOpenHub = useCallback((hubId: HubId) => {
    scrollToPageTop();
    setActiveHub(hubId);
    setStage('hub');
  }, []);

  const handleOpenDeck = useCallback((deckId: DeckId, sectionFilter?: DeckSectionFilter) => {
    scrollToPageTop();
    if (deckId === 'skills') {
      setStage('skills');
      return;
    }
    if (deckId === 'art-studio') {
      setStage('designs');
      return;
    }
    if (deckId === 'robotics-workshop' || deckId === 'cad-lab') {
      setActiveDeck(deckId);
      setActiveDeckFilter(sectionFilter ?? null);
      setStage('robotics');
      return;
    }
    if (deckId === 'badge-gym' && sectionFilter !== 'Badge') {
      setActiveDeck('badge-gym');
      setActiveDeckFilter('Certificate');
      setStage('certificates');
      return;
    }
    if (deckId === 'education') {
      setStage('education');
      return;
    }
    if (deckId === 'guild-hall') {
      setStage('experiences');
      return;
    }
    if (deckId === 'media-vault' || deckId === 'favorite-artworks') {
      setActiveDeck(deckId);
      setActiveDeckFilter(sectionFilter ?? null);
      setStage('favorite-media');
      return;
    }
    if (deckId === 'photography') {
      setStage('photography');
      return;
    }
    setActiveDeck(deckId);
    setActiveDeckFilter(sectionFilter ?? null);
    setStage('deck');
  }, []);

  const handleOpenSkills = useCallback(() => {
    scrollToPageTop();
    setStage('skills');
  }, []);

  const handleGoHome = useCallback(() => {
    scrollToPageTop();
    setStage('home');
  }, []);

  const handleOpenCustomSegment = useCallback(
    (segmentId: string, returnTarget?: CustomSegmentReturn) => {
      scrollToPageTop();
      if (returnTarget) {
        setCustomSegmentReturn(returnTarget);
      }
      setActiveCustomSegmentId(segmentId);
      setStage('custom-segment');
    },
    []
  );

  const handleReturnFromCustomSegment = useCallback(() => {
    scrollToPageTop();
    if (customSegmentReturn.kind === 'portfolio') {
      handleOpenPortfolioMap();
      return;
    }
    if (customSegmentReturn.kind === 'hub') {
      handleOpenHub(customSegmentReturn.hubId);
      return;
    }
    handleOpenDeck(customSegmentReturn.deckId, customSegmentReturn.sectionFilter);
  }, [customSegmentReturn, handleOpenDeck, handleOpenHub, handleOpenPortfolioMap]);

  // If currently open custom segment is deleted, return safely
  useEffect(() => {
    if (stage === 'custom-segment' && !activeCustomSegment) {
      handleReturnFromCustomSegment();
    }
  }, [stage, activeCustomSegment, handleReturnFromCustomSegment]);

  const handleSetPortfolioLayout = useCallback((nextLayout: 'grid' | 'map') => {
    setPortfolioLayout(nextLayout);
    try {
      localStorage.setItem(PORTFOLIO_LAYOUT_KEY, nextLayout);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const customSegmentReturnLabel =
    customSegmentReturn.kind === 'portfolio'
      ? 'Portfolio'
      : customSegmentReturn.kind === 'hub'
        ? HUB_CONFIGS[customSegmentReturn.hubId]?.title || 'Back'
        : customSegmentReturn.deckId === 'badge-gym'
          ? 'Credentials'
          : customSegmentReturn.deckId === 'cad-lab' ||
              customSegmentReturn.deckId === 'robotics-workshop'
            ? 'Projects'
            : customSegmentReturn.deckId === 'media-vault' ||
                customSegmentReturn.deckId === 'favorite-artworks'
              ? 'Favorite Media'
              : 'Portfolio';

  return (
    <div className="relative min-h-[100dvh] w-full bg-[#F5F7FA] text-[#0F172A]">
      {/* Stage 0: 3.0s Pixelated Classic Poké Ball Opening Intro (1.5x speed) */}
      {showIntro && (
        <Stage0Intro
          onComplete={handleIntroComplete}
          darkraiPreviewUrl={darkraiOfficialPreviewUrl}
        />
      )}

      {/* Mutually Exclusive Stage Mounting (Strict Stage Isolation) */}
      {stage === 'home' && (
        <Stage1Home
          darkraiOfficialPreviewUrl={darkraiOfficialPreviewUrl}
          onUploadDarkraiPreview={handleUploadDarkraiPreview}
          onReplayIntro={handleReplayIntro}
          onOpenPortfolio={handleOpenPortfolioMap}
          onOpenHub={handleOpenHub}
          onOpenDeck={handleOpenDeck}
          onOpenContact={() => setContactOpen(true)}
          onOpenCv={() => setCvOpen(true)}
          onOpenCloudinarySettings={() => setCloudinaryModalOpen(true)}
          onOpenProfileLinks={() => setProfileLinksModalOpen(true)}
          onNotify={notify}
        />
      )}

      {stage === 'portfolio' &&
        (portfolioLayout === 'map' ? (
          <StagePortfolioMap
            onGoHome={handleGoHome}
            onOpenHub={handleOpenHub}
            onOpenDeck={handleOpenDeck}
            onOpenContact={() => setContactOpen(true)}
            onSwitchToGrid={() => handleSetPortfolioLayout('grid')}
          />
        ) : (
          <StagePortfolioMinimal
            onGoHome={handleGoHome}
            onOpenHub={handleOpenHub}
            onOpenDeck={handleOpenDeck}
            onOpenCustomSegment={(segmentId) =>
              handleOpenCustomSegment(segmentId, { kind: 'portfolio' })
            }
            onOpenContact={() => setContactOpen(true)}
            onOpenMap={handleOpenPortfolioMap}
            onNotify={notify}
          />
        ))}

      {stage === 'hub' && (
        <Stage2Hub
          hubId={activeHub}
          onOpenPortfolio={handleOpenPortfolio}
          onGoHome={handleGoHome}
          onOpenHub={handleOpenHub}
          onOpenDeck={handleOpenDeck}
          onOpenSkills={handleOpenSkills}
          onOpenCustomSegment={(segmentId) =>
            handleOpenCustomSegment(segmentId, { kind: 'hub', hubId: activeHub })
          }
          onOpenContact={() => setContactOpen(true)}
          onNotify={notify}
        />
      )}

      {stage === 'skills' && (
        <StageSkills
          onBackToHub={() => handleOpenHub('credentials-skills')}
          onOpenPortfolio={handleOpenPortfolio}
          onGoHome={handleGoHome}
          onOpenHub={handleOpenHub}
          onOpenDeck={handleOpenDeck}
          onOpenContact={() => setContactOpen(true)}
          onOpenCloudinarySettings={() => setCloudinaryModalOpen(true)}
          onNotify={notify}
        />
      )}

      {stage === 'designs' && (
        <StageDesignsGallery
          onOpenPortfolio={handleOpenPortfolio}
          onGoHome={handleGoHome}
          onOpenHub={handleOpenHub}
          onOpenDeck={handleOpenDeck}
          onOpenContact={() => setContactOpen(true)}
          onOpenCloudinarySettings={() => setCloudinaryModalOpen(true)}
          onNotify={notify}
        />
      )}

      {stage === 'robotics' && (
        <StageRoboticsShowcase
          deckId={activeDeck === 'cad-lab' ? 'cad-lab' : 'robotics-workshop'}
          onBackToHub={() => handleOpenHub('projects')}
          onOpenPortfolio={handleOpenPortfolio}
          onGoHome={handleGoHome}
          onOpenHub={handleOpenHub}
          onOpenDeck={handleOpenDeck}
          onOpenCustomSegment={(segmentId) =>
            handleOpenCustomSegment(segmentId, {
              kind: 'deck',
              deckId: activeDeck === 'cad-lab' ? 'cad-lab' : 'robotics-workshop',
            })
          }
          onOpenContact={() => setContactOpen(true)}
          onOpenProfileLinks={() => setProfileLinksModalOpen(true)}
          onOpenCloudinarySettings={() => setCloudinaryModalOpen(true)}
          onNotify={notify}
        />
      )}

      {stage === 'certificates' && (
        <StageCertificatesGallery
          onBackToHub={() => handleOpenHub('credentials-skills')}
          onOpenPortfolio={handleOpenPortfolio}
          onSelectDeck={handleOpenDeck}
          onOpenCustomSegment={(segmentId) =>
            handleOpenCustomSegment(segmentId, {
              kind: 'deck',
              deckId: 'badge-gym',
              sectionFilter: 'Certificate',
            })
          }
          onGoHome={handleGoHome}
          onOpenHub={handleOpenHub}
          onOpenContact={() => setContactOpen(true)}
          onOpenCloudinarySettings={() => setCloudinaryModalOpen(true)}
          onNotify={notify}
        />
      )}

      {stage === 'education' && (
        <StageEducationTimeline
          onBackToPortfolio={handleOpenPortfolio}
          onGoHome={handleGoHome}
          onOpenHub={handleOpenHub}
          onOpenDeck={handleOpenDeck}
          onOpenContact={() => setContactOpen(true)}
          onOpenCloudinarySettings={() => setCloudinaryModalOpen(true)}
          onNotify={notify}
        />
      )}

      {stage === 'experiences' && (
        <StageExperienceTimeline
          onBackToPortfolio={handleOpenPortfolio}
          onGoHome={handleGoHome}
          onOpenHub={handleOpenHub}
          onOpenDeck={handleOpenDeck}
          onOpenContact={() => setContactOpen(true)}
          onOpenCloudinarySettings={() => setCloudinaryModalOpen(true)}
          onNotify={notify}
        />
      )}

      {stage === 'favorite-media' && (
        <StageFavoriteMedia
          deckId={activeDeck === 'media-vault' ? 'media-vault' : 'favorite-artworks'}
          sectionFilter={activeDeckFilter}
          onBackToHub={() => handleOpenHub('favorite-media')}
          onOpenPortfolio={handleOpenPortfolio}
          onSelectDeck={handleOpenDeck}
          onOpenCustomSegment={(segmentId) =>
            handleOpenCustomSegment(segmentId, {
              kind: 'deck',
              deckId: activeDeck === 'media-vault' ? 'media-vault' : 'favorite-artworks',
              sectionFilter: activeDeckFilter ?? undefined,
            })
          }
          onGoHome={handleGoHome}
          onOpenHub={handleOpenHub}
          onOpenContact={() => setContactOpen(true)}
          onOpenCloudinarySettings={() => setCloudinaryModalOpen(true)}
          onNotify={notify}
        />
      )}

      {stage === 'photography' && (
        <StagePhotographyGallery
          onBackToPortfolio={handleOpenPortfolio}
          onGoHome={handleGoHome}
          onOpenHub={handleOpenHub}
          onOpenDeck={handleOpenDeck}
          onOpenContact={() => setContactOpen(true)}
          onOpenCloudinarySettings={() => setCloudinaryModalOpen(true)}
          onNotify={notify}
        />
      )}

      {stage === 'deck' && (
        <Stage3CardDeck
          deckId={activeDeck}
          sectionFilter={activeDeckFilter}
          onOpenPortfolio={handleOpenPortfolio}
          onOpenHub={handleOpenHub}
          onSelectDeck={handleOpenDeck}
          onOpenCustomSegment={(segmentId) =>
            handleOpenCustomSegment(segmentId, {
              kind: 'deck',
              deckId: activeDeck,
              sectionFilter: activeDeckFilter ?? undefined,
            })
          }
          onGoHome={handleGoHome}
          onOpenContact={() => setContactOpen(true)}
          onOpenCloudinarySettings={() => setCloudinaryModalOpen(true)}
          onNotify={notify}
        />
      )}

      {stage === 'custom-segment' && activeCustomSegment && (
        <StageCustomSegment
          segment={activeCustomSegment}
          returnLabel={customSegmentReturnLabel}
          onBack={handleReturnFromCustomSegment}
          onOpenPortfolio={handleOpenPortfolio}
          onGoHome={handleGoHome}
          onOpenHub={handleOpenHub}
          onOpenDeck={handleOpenDeck}
          onOpenCustomSegment={(segmentId) => handleOpenCustomSegment(segmentId)}
          onOpenContact={() => setContactOpen(true)}
          onOpenCloudinarySettings={() => setCloudinaryModalOpen(true)}
          onNotify={notify}
        />
      )}

      {/* Global Contact Card Modal */}
      <TrainerCardModal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        onOpenProfileLinks={() => setProfileLinksModalOpen(true)}
        onNotify={notify}
      />

      {/* Owner-only Cloudinary Settings Modal */}
      <CloudinarySettingsModal
        open={cloudinaryModalOpen}
        onClose={() => setCloudinaryModalOpen(false)}
        onNotify={notify}
      />

      {/* Behance & GrabCAD Profile Links Modal */}
      <ProfileLinksModal
        open={profileLinksModalOpen}
        onClose={() => setProfileLinksModalOpen(false)}
        onNotify={notify}
      />

      {/* Print-ready A4 CV Preview Modal */}
      <CvPreviewModal open={cvOpen} onClose={() => setCvOpen(false)} />

      {/* Clean Bottom-Center Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-none bg-[#0F172A] border border-[#334155] text-xs font-medium text-white shadow-[0_14px_38px_rgba(15,23,42,0.28)] whitespace-nowrap pointer-events-none"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortfolioProvider>
        <PortfolioShell />
      </PortfolioProvider>
    </ErrorBoundary>
  );
}

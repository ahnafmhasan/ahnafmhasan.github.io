import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Portfolio ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#05070e] text-[#f4f6fb] flex items-center justify-center p-6">
          <div className="glass-modal max-w-md w-full p-7 space-y-4">
            <h2 className="font-display text-2xl font-bold text-white">Something Went Wrong</h2>
            <p className="text-sm text-white/70 leading-relaxed">
              We hit an unexpected issue while loading the portfolio view. Reloading usually clears
              it right up.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-full bg-[#f4f6fb] text-[#0f172a] text-sm font-semibold hover:bg-white transition-colors"
            >
              Reload Portfolio
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

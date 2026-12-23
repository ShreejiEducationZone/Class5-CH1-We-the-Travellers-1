import React, { useState, useCallback, useEffect } from 'react';
import { AppProvider } from './context/AppContext';
import { MascotProvider } from './context/MascotContext';
import { Sidebar } from './components/layout/Sidebar';
import { TopNavbar } from './components/layout/TopNavbar';
import { ContentArea } from './components/layout/ContentArea';
import { SplashScreen } from './components/layout/SplashScreen';
import { PointerOverlay } from './components/layout/PointerOverlay';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unexpected render error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-dvh w-full flex flex-col items-center justify-center bg-[#f5f6f8] px-6 text-center">
          <h1 className="text-xl font-bold text-slate-900 mb-2">Something went wrong</h1>
          <p className="text-sm text-slate-600 mb-4 max-w-md">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
          >
            Reload App
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
  }, []);

  useEffect(() => {
    if (!showSplash) return;
    const failsafe = window.setTimeout(() => {
      setShowSplash(false);
    }, 2600);
    return () => window.clearTimeout(failsafe);
  }, [showSplash]);

  return (
    <AppErrorBoundary>
      <AppProvider>
        <MascotProvider>
          {showSplash && <SplashScreen onComplete={handleSplashComplete} />}
          <PointerOverlay />
          <div className="h-dvh w-full flex bg-[#f5f6f8] font-sans text-slate-900 overflow-hidden flex-col md:flex-row">
            <Sidebar />
            <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
              <TopNavbar />
              <ContentArea />
            </div>
          </div>
        </MascotProvider>
      </AppProvider>
    </AppErrorBoundary>
  );
}

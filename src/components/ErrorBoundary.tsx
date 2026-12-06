import { Component, type ErrorInfo, type ReactNode } from 'react';
import { IconAlertTriangle, IconRefresh } from '@tabler/icons-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(readable);
      if (parsed && typeof parsed.error === 'string') {
        readable = parsed.error;
      }
    } catch {
      // Keep plain message
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error('ErrorBoundary caught error:', error.message, info.componentStack);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F6F8] text-[#1A2B3C] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-[#D9E2EC] bg-white p-7 text-center space-y-4 shadow-sm">
            <IconAlertTriangle className="h-10 w-10 text-[#8F601A] mx-auto" stroke={1.75} />
            <h1 className="text-xl font-bold text-[#1A2B3C]">Something went wrong</h1>
            <p className="text-sm text-[#4B6075] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2B5B84] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#204668] transition"
            >
              <IconRefresh className="h-4 w-4" stroke={1.75} />
              <span>Reload Nevx Store</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

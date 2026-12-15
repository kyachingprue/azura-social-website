import {Component, type ErrorInfo, type ReactNode} from 'react';
import {Button} from '@/src/components/ui/Button';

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
    return {
      hasError: true,
      message: error.message || 'An unexpected interface error occurred.',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application render failed', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-slate-900 dark:bg-[#060D1B] dark:text-slate-100">
          <div className="max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center dark:border-slate-800 dark:bg-[#0B1426]">
            <h1 className="font-display text-lg font-bold">Unable to display this view</h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {this.state.message}
            </p>
            <div className="mt-5 flex justify-center">
              <Button
                onClick={() => {
                  this.setState({hasError: false, message: ''});
                  window.location.replace('/');
                }}
              >
                Reload Feed
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

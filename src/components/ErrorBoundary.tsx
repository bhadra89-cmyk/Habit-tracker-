import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let message = 'Something went wrong while loading your habit data.';
    if (error.message.includes('Quota exceeded')) {
      message =
        'Daily database quota reached. Your progress is safe and quota resets at midnight Pacific.';
    } else if (error.message.includes('Missing or insufficient permissions')) {
      message = 'Please sign in with a verified Google account to access your habits.';
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error) {
    console.error('Anchor ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] flex items-center justify-center p-6 bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
          <div className="max-w-md w-full rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 flex flex-col gap-4">
            <h1 className="font-headline text-2xl font-semibold">Unable to display view</h1>
            <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="self-start px-5 py-2.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
            >
              Reload app
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

import React, { memo } from "react";
import Navigation from "./app/components/Navigation";
import Footer from "./app/components/Footer";

// Error fallback component
function errorFallback({ error, resetErrorBoundary }: { error: Error; resetErrorBoundary: () => void }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-6">
        <div className="flex items-center justify-center w-12 h-12 mx-auto bg-red-100 rounded-full">
          <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 19.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        </div>
        <div className="mt-4 text-center">
          <h3 className="text-lg font-medium text-gray-900">Something went wrong</h3>
          <p className="mt-2 text-sm text-gray-500">{error.message}</p>
          <button
            onClick={resetErrorBoundary}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Try again
          </button>
        </div>
      </div>
    </div>
  );
}

export { errorFallback as ErrorFallback };

// Memoized main content component - uses Next.js pages routing
const mainContent = memo(function renderMainContent() {
  return (
    <main className="relative z-10" id="main-content" role="main">
      {/* Homepage rendered via Next.js app router */}
    </main>
  );
});

// Memoized app layout component
const appLayout = memo(function renderAppLayout() {
  return (
    <div className="min-h-screen bg-slate-900">
      <Navigation />
      {React.createElement(mainContent)}
      <Footer />
    </div>
  );
});

const app = memo(function renderApp() {
  return React.createElement(appLayout);
});

app.displayName = 'App';
export default app;

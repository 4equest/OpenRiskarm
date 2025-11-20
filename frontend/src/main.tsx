import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import './index.css';
import App from './App.tsx';
import { AuthProvider } from './utils/auth.tsx';
import { useAutoResizeTextarea } from './utils/helpers';

// Start the mock server in development
if (import.meta.env.VITE_CF_PAGES === 'true') {
  (async () => {
    const { worker } = await import('./mocks/browser');
    worker.start();
  })();
}

// App with providers, to be used as the root component for the router
const AppWithProviders = () => {
  useAutoResizeTextarea();
  return (
    <AuthProvider>
      <App />
    </AuthProvider>
  );
};

const router = createBrowserRouter([{
  path: "/*",
  Component: AppWithProviders,
}]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);

import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { queryClient } from './app/query-client.js';
import { router } from './app/router.js';
import { AppLockGate } from './features/app-lock/AppLockGate.js';
import { SessionGate } from './features/auth/SessionGate.js';
import { BackButton } from './features/back-button/BackButton.js';
import { findLegalDocument } from './features/legal/titles.js';
import { PermissionsGate } from './features/permissions/PermissionsGate.js';
import { isNative } from './platform/native-plugins.js';
import { NetworkProgress } from './shared/ui/NetworkProgress.js';
import './index.css';

const AppUpdatePrompt = lazy(() => import('./features/app-update/AppUpdatePrompt.js'));

const LegalPage = lazy(() => import('./features/legal/LegalPage.js'));
const legalDocument = findLegalDocument(location.pathname);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {legalDocument ? (
      <Suspense>
        <LegalPage id={legalDocument} />
      </Suspense>
    ) : (
      <QueryClientProvider client={queryClient}>
        <NetworkProgress />
        <BackButton />
        <AppLockGate>
          <PermissionsGate>
            {isNative && (
              <Suspense>
                <AppUpdatePrompt />
              </Suspense>
            )}
            <SessionGate>
              <RouterProvider router={router} />
            </SessionGate>
          </PermissionsGate>
        </AppLockGate>
      </QueryClientProvider>
    )}
  </StrictMode>,
);

import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { queryClient } from './app/query-client.js';
import { router } from './app/router.js';
import { AppLockGate } from './features/app-lock/AppLockGate.js';
import { SessionGate } from './features/auth/SessionGate.js';
import { BackButton } from './features/back-button/BackButton.js';
import { PermissionsGate } from './features/permissions/PermissionsGate.js';
import { NetworkProgress } from './shared/ui/NetworkProgress.js';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <NetworkProgress />
      <BackButton />
      <AppLockGate>
        <PermissionsGate>
          <SessionGate>
            <RouterProvider router={router} />
          </SessionGate>
        </PermissionsGate>
      </AppLockGate>
    </QueryClientProvider>
  </StrictMode>,
);

'use client';

import { Suspense } from 'react';
import { WebsiteIntegrationPage } from '@/components/modules/integrations/website/WebsiteIntegrationPage';

export default function WebsiteIntegrationRoute() {
  return (
    <Suspense>
      <WebsiteIntegrationPage />
    </Suspense>
  );
}

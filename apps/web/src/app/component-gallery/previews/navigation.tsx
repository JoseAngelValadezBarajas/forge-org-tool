import type { ReactNode } from 'react';
import { Breadcrumbs, CardV2 } from '@forge-org/ui';

export function renderNavigationPreview(componentId: string): ReactNode | null {
  if (componentId !== 'breadcrumbs') return null;
  return (
    <CardV2>
      <Breadcrumbs
        items={[
          { label: 'Workspace', href: '#' },
          { label: 'Project', href: '#' },
          { label: 'Feature' },
        ]}
      />
    </CardV2>
  );
}

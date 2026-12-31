import type { ReactNode } from 'react';
import { ButtonV2, CardV2, SectionHeader } from '@forge-org/ui';

export function renderSurfaceDataPreview(componentId: string): ReactNode | null {
  if (componentId !== 'section-header') return null;
  return (
    <CardV2>
      <SectionHeader
        headingLevel={3}
        eyebrow="Shared composition"
        title="SectionHeader"
        counter={12}
        actions={<ButtonV2 variant="ghost">Action</ButtonV2>}
      />
    </CardV2>
  );
}

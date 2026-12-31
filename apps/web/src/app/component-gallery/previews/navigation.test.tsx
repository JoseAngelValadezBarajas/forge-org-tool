// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it } from 'vitest';
import { renderNavigationPreview } from './navigation';

describe('navigation category previews', () => {
  afterEach(cleanup);

  it('renders labeled breadcrumbs and ignores unrelated IDs', () => {
    render(renderNavigationPreview('breadcrumbs'));
    expect(screen.getByRole('navigation')).toHaveTextContent('Feature');
    expect(renderNavigationPreview('tabs')).toBeNull();
  });
});

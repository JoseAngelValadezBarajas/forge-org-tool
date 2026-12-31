// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it } from 'vitest';
import { renderSurfaceDataPreview } from './surfaces-data';

describe('surface and data previews', () => {
  afterEach(cleanup);

  it('renders the shared SectionHeader counter and action composition', () => {
    render(renderSurfaceDataPreview('section-header'));
    expect(screen.getByRole('heading', { name: 'SectionHeader' })).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Action' })).toBeInTheDocument();
    expect(renderSurfaceDataPreview('input')).toBeNull();
  });
});

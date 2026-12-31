// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it } from 'vitest';
import { renderFormPreview } from './forms';

describe('form category previews', () => {
  afterEach(cleanup);

  it('renders labeled field states and returns null for unrelated IDs', () => {
    render(renderFormPreview('form-field'));
    expect(screen.getByLabelText('Disabled field')).toBeDisabled();
    expect(renderFormPreview('card')).toBeNull();
  });

  it('renders validation and disabled textarea states accessibly', () => {
    render(renderFormPreview('textarea'));
    expect(screen.getByLabelText('Default textarea')).toBeInTheDocument();
    expect(screen.getByLabelText('Invalid textarea')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Disabled textarea')).toBeDisabled();
  });
});

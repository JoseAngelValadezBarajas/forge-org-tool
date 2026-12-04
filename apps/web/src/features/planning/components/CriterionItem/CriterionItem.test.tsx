import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Criterion } from '@forge-org/api-client';
import { CriterionItem } from './CriterionItem';

const criterion: Criterion = {
  id: 'c1',
  feature_id: 'f1',
  description: 'Keyboard accessible',
  position: 0,
  satisfied: true,
  created_at: '',
  updated_at: '',
};

describe('CriterionItem', () => {
  afterEach(cleanup);
  it('offers a compact, keyboard-accessible satisfaction checkbox', () => {
    const change = vi.fn();
    render(
      <ul>
        <CriterionItem criterion={criterion} compact onSatisfiedChange={change} />
      </ul>,
    );
    const checkbox = screen.getByRole('checkbox', { name: 'Satisfy Keyboard accessible' });
    expect(checkbox).toBeChecked();
    fireEvent.click(checkbox);
    expect(change).toHaveBeenCalledWith(false);
  });
  it('draws a circle when pending and a bare check when satisfied, keeping the checkbox semantics', () => {
    const { container, rerender } = render(
      <ul>
        <CriterionItem criterion={{ ...criterion, satisfied: false }} compact />
      </ul>,
    );
    expect(screen.getByRole('checkbox')).not.toBeChecked();
    expect(container.querySelector('svg circle')).not.toBeNull();
    expect(container.querySelector('svg path')).toBeNull();
    rerender(
      <ul>
        <CriterionItem criterion={criterion} compact />
      </ul>,
    );
    expect(screen.getByRole('checkbox')).toBeChecked();
    expect(container.querySelector('svg path')).not.toBeNull();
    expect(container.querySelector('svg circle')).toBeNull();
  });
  it('cannot be changed on an archived item', () => {
    const change = vi.fn();
    render(
      <ul>
        <CriterionItem criterion={criterion} compact archived onSatisfiedChange={change} />
      </ul>,
    );
    const checkbox = screen.getByRole('checkbox', { name: 'Satisfy Keyboard accessible' });
    expect(checkbox).toBeDisabled();
    fireEvent.click(checkbox);
    expect(change).not.toHaveBeenCalled();
  });
  it('announces criterion satisfaction without implying verification', () => {
    render(
      <ul>
        <CriterionItem criterion={criterion} />
      </ul>,
    );
    expect(screen.getByRole('listitem')).toHaveAttribute('data-state', 'Satisfied');
    expect(screen.getByText('Satisfied')).toBeInTheDocument();
    expect(screen.getByText('Keyboard accessible')).toBeInTheDocument();
  });
});

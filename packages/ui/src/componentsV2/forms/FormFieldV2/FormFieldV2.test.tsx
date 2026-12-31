import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { SelectV2 } from '../SelectV2';
import { TextareaV2 } from '../TextareaV2';
import { TextInputV2 } from '../TextInputV2';
import { FormFieldV2 } from './FormFieldV2';

afterEach(cleanup);

describe('FormFieldV2', () => {
  it('names the control with its visible label', () => {
    render(
      <FormFieldV2 label="Project name">{(control) => <TextInputV2 {...control} />}</FormFieldV2>,
    );
    const input = screen.getByLabelText('Project name');
    expect(input.tagName).toBe('INPUT');
    expect(screen.getByText('Project name').tagName).toBe('LABEL');
    expect(screen.getByText('Project name')).toHaveAttribute('for', input.id);
  });

  it('clones an element child and keeps its own id', () => {
    render(
      <FormFieldV2 label="Notes">
        <TextareaV2 id="my-notes" />
      </FormFieldV2>,
    );
    expect(screen.getByLabelText('Notes')).toHaveAttribute('id', 'my-notes');
  });

  it('lets controlId fix the id', () => {
    render(
      <FormFieldV2 label="Name" controlId="name-field">
        {(control) => <TextInputV2 {...control} />}
      </FormFieldV2>,
    );
    expect(screen.getByLabelText('Name')).toHaveAttribute('id', 'name-field');
  });

  it('marks a required field visually and for assistive technology without native validation', () => {
    render(
      <FormFieldV2 label="Email" required>
        {(control) => <TextInputV2 {...control} />}
      </FormFieldV2>,
    );
    const input = screen.getByLabelText(/Email/);
    expect(input).toHaveAttribute('aria-required', 'true');
    expect(input).not.toHaveAttribute('required');
    const star = screen.getByText('*');
    expect(star).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('textbox', { name: 'Email' })).toBe(input);
  });

  it('describes the control with its hint, then its error', () => {
    render(
      <FormFieldV2 label="Email" hint="We never share it." error="Enter a valid email.">
        {(control) => <TextInputV2 {...control} />}
      </FormFieldV2>,
    );
    const input = screen.getByLabelText('Email');
    const hint = screen.getByText('We never share it.');
    const error = screen.getByText('Enter a valid email.');
    expect(input).toHaveAccessibleDescription('We never share it. Enter a valid email.');
    expect(input.getAttribute('aria-describedby')).toBe(`${hint.id} ${error.parentElement?.id}`);
    expect(input).toBeInvalid();
  });

  it('is valid, undescribed and has an empty live region without hint or error', () => {
    const { container } = render(
      <FormFieldV2 label="Name">{(control) => <TextInputV2 {...control} />}</FormFieldV2>,
    );
    const input = screen.getByLabelText('Name');
    expect(input).not.toHaveAttribute('aria-describedby');
    expect(input).not.toHaveAttribute('aria-invalid');
    const live = container.querySelector('[aria-live="polite"]');
    expect(live).toBeEmptyDOMElement();
  });

  it('announces an error that appears later through the same live region', () => {
    const { container, rerender } = render(
      <FormFieldV2 label="Name">{(control) => <TextInputV2 {...control} />}</FormFieldV2>,
    );
    const live = container.querySelector('[aria-live="polite"]');
    rerender(
      <FormFieldV2 label="Name" error="Required">
        {(control) => <TextInputV2 {...control} />}
      </FormFieldV2>,
    );
    expect(container.querySelector('[aria-live="polite"]')).toBe(live);
    expect(live).toHaveTextContent('Required');
    expect(screen.getByLabelText('Name')).toBeInvalid();
  });

  it('keeps ids stable across renders and unique across fields', () => {
    const view = (error?: string) => (
      <>
        <FormFieldV2 label="First" error={error}>
          {(control) => <TextInputV2 {...control} />}
        </FormFieldV2>
        <FormFieldV2 label="Second" error={error}>
          {(control) => <TextInputV2 {...control} />}
        </FormFieldV2>
      </>
    );
    const { rerender } = render(view());
    const [first, second] = [screen.getByLabelText('First').id, screen.getByLabelText('Second').id];
    expect(first).not.toBe(second);
    rerender(view('Oops'));
    expect(screen.getByLabelText('First').id).toBe(first);
    expect(screen.getByLabelText('Second').id).toBe(second);
  });

  it('merges an existing aria-describedby on an element child', () => {
    render(
      <>
        <p id="extra">Extra help</p>
        <FormFieldV2 label="Notes" hint="Hint">
          <TextareaV2 aria-describedby="extra" />
        </FormFieldV2>
      </>,
    );
    expect(screen.getByLabelText('Notes')).toHaveAccessibleDescription('Extra help Hint');
  });

  it('composes with TextareaV2 and SelectV2', () => {
    render(
      <>
        <FormFieldV2 label="Notes" required error="Too short">
          {(control) => <TextareaV2 {...control} />}
        </FormFieldV2>
        <FormFieldV2 label="Environment" hint="Where it runs">
          {(control) => (
            <SelectV2 {...control}>
              <option>Development</option>
            </SelectV2>
          )}
        </FormFieldV2>
      </>,
    );
    expect(screen.getByLabelText(/Notes/).tagName).toBe('TEXTAREA');
    expect(screen.getByLabelText(/Notes/)).toBeInvalid();
    expect(screen.getByRole('combobox', { name: 'Environment' })).toHaveAccessibleDescription(
      'Where it runs',
    );
  });

  it('forwards its ref and props to the root and does not own validation', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <FormFieldV2 ref={ref} label="Name" className="custom" data-testid="field">
        {(control) => <TextInputV2 {...control} defaultValue="" />}
      </FormFieldV2>,
    );
    expect(ref.current).toBe(screen.getByTestId('field'));
    expect(ref.current).toHaveClass('custom');
    expect(ref.current).not.toHaveAttribute('data-invalid');
  });
});

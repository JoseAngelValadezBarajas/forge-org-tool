import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { createRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TextareaV2 } from './TextareaV2';

afterEach(cleanup);

describe('TextareaV2', () => {
  it('renders a native textarea with the md size, three rows and vertical resizing', () => {
    render(<TextareaV2 aria-label="Notes" />);
    const area = screen.getByRole('textbox', { name: 'Notes' });
    expect(area.tagName).toBe('TEXTAREA');
    expect(area).toHaveAttribute('data-size', 'md');
    expect(area).toHaveAttribute('data-resize', 'vertical');
    expect(area).toHaveAttribute('rows', '3');
    expect(area).not.toHaveAttribute('size');
  });

  it.each(['sm', 'md', 'lg'] as const)('exposes the %s size', (size) => {
    render(<TextareaV2 aria-label="Notes" size={size} />);
    expect(screen.getByRole('textbox')).toHaveAttribute('data-size', size);
  });

  it('can turn resizing off and set its rows', () => {
    render(<TextareaV2 aria-label="Notes" resize="none" rows={6} />);
    const area = screen.getByRole('textbox');
    expect(area).toHaveAttribute('data-resize', 'none');
    expect(area).toHaveAttribute('rows', '6');
  });

  it('works uncontrolled and keeps multiline content', () => {
    render(<TextareaV2 aria-label="Notes" defaultValue={'one\ntwo'} />);
    const area = screen.getByRole('textbox') as HTMLTextAreaElement;
    expect(area.value).toBe('one\ntwo');
    fireEvent.change(area, { target: { value: 'one\ntwo\nthree' } });
    expect(area.value).toBe('one\ntwo\nthree');
  });

  it('works controlled', () => {
    function Controlled() {
      const [value, setValue] = useState('a');
      return (
        <TextareaV2
          aria-label="Notes"
          value={value}
          onChange={(event) => setValue(event.target.value.toUpperCase())}
        />
      );
    }
    render(<Controlled />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'abc' } });
    expect(screen.getByRole('textbox')).toHaveValue('ABC');
  });

  it('passes disabled, readOnly, required and invalid through natively', () => {
    const onChange = vi.fn();
    render(
      <>
        <TextareaV2 aria-label="Disabled" disabled />
        <TextareaV2 aria-label="Read only" readOnly defaultValue="fixed" onChange={onChange} />
        <TextareaV2 aria-label="Required" required />
        <TextareaV2 aria-label="Invalid" aria-invalid="true" />
      </>,
    );
    expect(screen.getByRole('textbox', { name: 'Disabled' })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: 'Read only' })).toHaveAttribute('readonly');
    expect(screen.getByRole('textbox', { name: 'Required' })).toBeRequired();
    expect(screen.getByRole('textbox', { name: 'Invalid' })).toBeInvalid();
  });

  it('forwards its ref, native props and class name', () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(
      <TextareaV2
        ref={ref}
        aria-label="Notes"
        name="notes"
        maxLength={20}
        placeholder="Write"
        className="custom"
      />,
    );
    const area = screen.getByRole('textbox');
    expect(ref.current).toBe(area);
    expect(area).toHaveAttribute('name', 'notes');
    expect(area).toHaveAttribute('maxlength', '20');
    expect(area).toHaveAttribute('placeholder', 'Write');
    expect(area).toHaveClass('custom');
  });
});

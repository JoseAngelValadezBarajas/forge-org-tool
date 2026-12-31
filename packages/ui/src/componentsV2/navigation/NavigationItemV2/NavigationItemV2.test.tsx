/* eslint-disable jsx-a11y/anchor-has-content -- upstream router fixtures receive their content as spread props. */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { createRef, forwardRef, type AnchorHTMLAttributes } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NavigationItemV2 } from './NavigationItemV2';

afterEach(cleanup);

describe('NavigationItemV2', () => {
  it('renders a link when it has an href and does not use tab semantics', () => {
    render(<NavigationItemV2 href="/inbox" label="Inbox" />);
    const link = screen.getByRole('link', { name: 'Inbox' });
    expect(link).toHaveAttribute('href', '/inbox');
    expect(screen.queryByRole('tab')).toBeNull();
  });

  it('renders a button without an href', () => {
    const onClick = vi.fn();
    render(<NavigationItemV2 label="Open" onClick={onClick} />);
    const button = screen.getByRole('button', { name: 'Open' });
    expect(button).toHaveAttribute('type', 'button');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('marks the active item with aria-current and allows another token', () => {
    const { rerender } = render(<NavigationItemV2 href="#a" label="A" active />);
    expect(screen.getByRole('link')).toHaveAttribute('aria-current', 'page');
    rerender(<NavigationItemV2 href="#a" label="A" active current="location" />);
    expect(screen.getByRole('link')).toHaveAttribute('aria-current', 'location');
    rerender(<NavigationItemV2 href="#a" label="A" />);
    expect(screen.getByRole('link')).not.toHaveAttribute('aria-current');
  });

  it('hides the decorative icon and keeps the label as the accessible name', () => {
    render(<NavigationItemV2 href="#a" label="Tags" icon={<svg data-testid="icon" />} />);
    expect(screen.getByTestId('icon').parentElement).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('link', { name: 'Tags' })).toBeInTheDocument();
  });

  it('shows trailing content only in the horizontal layout', () => {
    const { rerender } = render(<NavigationItemV2 href="#a" label="Inbox" trailing="12" />);
    expect(screen.getByText('12')).toBeInTheDocument();
    rerender(<NavigationItemV2 href="#a" label="Inbox" trailing="12" orientation="vertical" />);
    expect(screen.queryByText('12')).toBeNull();
    expect(screen.getByRole('link')).toHaveAttribute('data-orientation', 'vertical');
  });

  it('disables a button natively and ignores clicks', () => {
    const onClick = vi.fn();
    render(<NavigationItemV2 label="Off" disabled active onClick={onClick} />);
    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    expect(button).not.toHaveAttribute('aria-current');
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('renders a disabled link as an inert span that cannot be followed or focused', () => {
    const onClick = vi.fn();
    render(
      <NavigationItemV2
        href="/x"
        target="_blank"
        label="Off"
        disabled
        onClick={onClick}
        data-testid="off"
      />,
    );
    const item = screen.getByTestId('off');
    expect(item.tagName).toBe('SPAN');
    expect(item).toHaveAttribute('role', 'link');
    expect(item).toHaveAttribute('aria-disabled', 'true');
    for (const attribute of ['href', 'target', 'tabindex'])
      expect(item).not.toHaveAttribute(attribute);
    expect(fireEvent.click(item)).toBe(true);
    fireEvent.mouseDown(item, { button: 1 });
    fireEvent(item, new MouseEvent('auxclick', { bubbles: true, button: 1 }));
    fireEvent.contextMenu(item);
    expect(onClick).not.toHaveBeenCalled();
    item.focus();
    expect(item).not.toHaveFocus();
  });

  it('never renders a router component while disabled, whatever props it receives', () => {
    let renders = 0;
    const Link = forwardRef<
      HTMLAnchorElement,
      AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }
    >(({ to, ...props }, ref) => {
      renders += 1;
      return <a ref={ref} href={`#${to}`} {...props} />;
    });
    const onClick = vi.fn();
    const { rerender } = render(
      <NavigationItemV2
        as={Link}
        componentProps={{ to: '/inbox', 'data-extra': 'kept' }}
        label="Inbox"
        onClick={onClick}
      />,
    );
    expect(renders).toBeGreaterThan(0);
    renders = 0;
    rerender(
      <NavigationItemV2
        as={Link}
        componentProps={{ to: '/inbox', 'data-extra': 'kept' }}
        label="Inbox"
        onClick={onClick}
        disabled
      />,
    );
    expect(renders).toBe(0);
    expect(document.querySelector('a')).toBeNull();
    const inert = screen.getByRole('link', { name: 'Inbox' });
    expect(inert).toHaveAttribute('aria-disabled', 'true');
    expect(inert).not.toHaveAttribute('href');
    expect(inert).not.toHaveAttribute('to');
    fireEvent.click(inert);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('keeps a disabled button native', () => {
    render(<NavigationItemV2 as="button" label="Off" disabled />);
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('composes with a router link component and forwards its props', () => {
    const Link = forwardRef<
      HTMLAnchorElement,
      AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }
    >(({ to, ...props }, ref) => <a ref={ref} href={`#${to}`} {...props} />);
    const ref = createRef<HTMLElement>();
    render(
      <NavigationItemV2
        ref={ref}
        as={Link}
        componentProps={{ to: '/inbox' }}
        label="Inbox"
        active
      />,
    );
    const link = screen.getByRole('link', { name: 'Inbox' });
    expect(link).toHaveAttribute('href', '#/inbox');
    expect(link).toHaveAttribute('aria-current', 'page');
    expect(ref.current).toBe(link);
  });

  it('keeps long labels in the document flow', () => {
    render(
      <NavigationItemV2
        href="#a"
        label="An extraordinarily long destination label that has to wrap"
      />,
    );
    expect(screen.getByRole('link')).toHaveTextContent('An extraordinarily long destination label');
  });
});

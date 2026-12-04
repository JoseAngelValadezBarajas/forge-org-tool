import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, expect, it } from 'vitest';

afterEach(cleanup);
import { NavigationItem } from './NavigationItem';
it('uses route-aware current-page semantics', () => {
  render(
    <MemoryRouter initialEntries={['/projects']}>
      <NavigationItem to="/projects" label="Projects" />
    </MemoryRouter>,
  );
  expect(screen.getByRole('link', { name: /Projects/ })).toHaveAttribute('aria-current', 'page');
});

it('renders a React icon node while preserving the accessible navigation label', () => {
  render(
    <MemoryRouter initialEntries={['/projects']}>
      <NavigationItem
        to="/projects"
        label="Projects"
        icon={<span data-testid="navigation-icon" aria-hidden="true" />}
      />
    </MemoryRouter>,
  );

  expect(screen.getByTestId('navigation-icon')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Projects' })).toHaveAttribute('aria-current', 'page');
});

it('renders disabled navigation as an inaccessible-to-activation item', () => {
  function CurrentLocation() {
    return <output>{useLocation().pathname}</output>;
  }

  const { container } = render(
    <MemoryRouter initialEntries={['/']}>
      <NavigationItem to="/projects" label="Projects" disabled />
      <CurrentLocation />
    </MemoryRouter>,
  );

  const item = container.querySelector('[aria-disabled], a') as HTMLElement;
  expect(item).toHaveAttribute('aria-disabled', 'true');
  expect(item.closest('a')).toBeNull();
  expect(item).not.toHaveAttribute('tabindex');

  fireEvent.click(item);
  fireEvent.keyDown(item, { key: 'Enter' });

  expect(screen.getByRole('status')).toHaveTextContent('/');
});

it('lets a query-string destination decide being current, and renders the vertical layout', () => {
  render(
    <MemoryRouter initialEntries={['/']}>
      <NavigationItem to="/?view=verify" label="Review" orientation="vertical" active={false} />
      <NavigationItem to="/?view=upcoming" label="Upcoming" orientation="vertical" active />
    </MemoryRouter>,
  );

  expect(screen.getByRole('link', { name: 'Review' })).not.toHaveAttribute('aria-current');
  expect(screen.getByRole('link', { name: 'Review' })).toHaveAttribute(
    'data-orientation',
    'vertical',
  );
  expect(screen.getByRole('link', { name: 'Upcoming' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('link', { name: 'Upcoming' })).toHaveAttribute('href', '/?view=upcoming');
});

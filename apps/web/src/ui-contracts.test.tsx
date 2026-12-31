import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { describe, expect, it } from 'vitest';
import { FormField, SearchField, Textarea } from '@forge-org/ui';

describe('public shared component contracts', () => {
  it('forwards native form contracts through shared controls', () => {
    render(
      <form>
        <FormField label="Workspace name" hint="Required">
          <input name="workspace" defaultValue="Forge" />
        </FormField>
        <Textarea aria-label="Description" defaultValue="Local first" />
        <SearchField aria-label="Search projects" defaultValue="alpha" />
      </form>,
    );

    expect(screen.getByLabelText('Workspace name')).toHaveValue('Forge');
    expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue('Local first');
    expect(screen.getByRole('searchbox', { name: 'Search projects' })).toHaveValue('alpha');
    expect(screen.getByText('Required')).toBeInTheDocument();
  });
});

import { describe, expect, it } from 'vitest';
import { workItemActions, workItemIdentifier } from './model';

describe('work item model', () => {
  it('names a work item by kind and stored id', () => {
    expect(workItemIdentifier({ id: 'abcdef1234', kind: 'story' })).toBe('US-ABCDEF12');
    expect(workItemIdentifier({ id: 'abcdef1234', kind: 'bug' })).toBe('BUG-ABCDEF12');
  });

  it('offers the next step of each status, and nothing once done', () => {
    expect(workItemActions('in_progress')).toEqual([
      { label: 'Enviar a Verify', status: 'verify', primary: true },
    ]);
    expect(workItemActions('verify').map((action) => action.status)).toEqual([
      'done',
      'in_progress',
    ]);
    expect(workItemActions('verify')[1].primary).toBe(false);
    expect(workItemActions('ready').map((action) => action.status)).toEqual(['in_progress']);
    expect(workItemActions('backlog')[0].label).toBe('Iniciar trabajo');
    expect(workItemActions('done')).toEqual([]);
  });
});

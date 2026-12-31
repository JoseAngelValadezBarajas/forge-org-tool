/**
 * A disabled link must not be able to navigate by click, keyboard, auxiliary click
 * or the context menu. Rather than trusting an arbitrary router component to honor
 * `disabled`, the navigation components render a plain `span` with the ARIA disabled
 * link pattern. Only presentation and accessibility props survive: anything that
 * could carry a destination (`href`, `to`, `target`, handlers) is dropped.
 */
export function inertLinkProps(props: Record<string, unknown>): Record<string, unknown> {
  const kept: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props)) {
    if (key === 'className' || key === 'style' || key === 'id' || key === 'title')
      kept[key] = value;
    else if (key.startsWith('aria-') || key.startsWith('data-')) kept[key] = value;
  }
  return kept;
}

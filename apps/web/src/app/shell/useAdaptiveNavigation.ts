import { useLayoutEffect, useState, type RefObject } from 'react';
import { fitsFiveDestinations } from './destinations';

function longestWord(label: string): string {
  return label
    .split(/\s+/)
    .reduce((longest, word) => (word.length > longest.length ? word : longest), '');
}

/**
 * Whether the five-destination bottom bar is legible.
 *
 * The decision follows the space the labels really get, not the operating system: it measures
 * the rendered longest word of every label in the item's own font, so system text scaling,
 * a narrow window and long translations all count. User text scaling is never limited; when
 * five labels would be cramped the caller shows four and moves Upcoming to More.
 *
 * Measuring always uses five cells, whatever is shown, so the result cannot flip back and
 * forth when the bar changes its own item count.
 */
export function useFiveDestinationsFit(
  navRef: RefObject<HTMLElement | null>,
  labels: string[],
): boolean {
  const [fits, setFits] = useState(true);
  const key = labels.join('|');

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const words = key.split('|').map(longestWord);

    function measure() {
      const container = nav!.clientWidth;
      const item = nav!.querySelector<HTMLElement>('[data-orientation="vertical"]');
      const label = item?.lastElementChild as HTMLElement | null | undefined;
      if (!item || !label || container <= 0) return;
      const style = getComputedStyle(item);
      const padding = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      const widths = words.map((word) => {
        const probe = document.createElement('span');
        probe.className = label.className;
        probe.textContent = word;
        probe.setAttribute('aria-hidden', 'true');
        probe.style.cssText =
          'position:absolute;visibility:hidden;white-space:nowrap;hyphens:manual;width:auto;pointer-events:none';
        item.appendChild(probe);
        const width = probe.getBoundingClientRect().width;
        probe.remove();
        return width;
      });
      setFits(fitsFiveDestinations(container, widths, padding));
    }

    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(nav);
    window.addEventListener('resize', measure);
    void document.fonts?.ready.then(measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [navRef, key]);

  return fits;
}

function isEditable(element: Element | null): boolean {
  if (!element) return false;
  const tag = element.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    (element as HTMLElement).isContentEditable
  );
}

/**
 * True while the on-screen keyboard covers part of the viewport and a field has focus, so the
 * fixed bottom bar can step aside instead of sitting on top of the field being edited.
 */
export function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);

  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    let tallest = Math.max(window.innerHeight, viewport.height);
    function update() {
      tallest = Math.max(tallest, window.innerHeight, viewport!.height);
      setOpen(viewport!.height < tallest * 0.75 && isEditable(document.activeElement));
    }
    viewport.addEventListener('resize', update);
    document.addEventListener('focusin', update);
    document.addEventListener('focusout', update);
    return () => {
      viewport.removeEventListener('resize', update);
      document.removeEventListener('focusin', update);
      document.removeEventListener('focusout', update);
    };
  }, []);

  return open;
}

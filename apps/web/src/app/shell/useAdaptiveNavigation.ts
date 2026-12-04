import { useLayoutEffect, useState, type RefObject } from 'react';
import {
  BOTTOM_LEVELS,
  DESTINATIONS,
  fitsFiveDestinations,
  type DestinationId,
} from './destinations';

function longestWord(label: string): string {
  return label
    .split(/\s+/)
    .reduce((longest, word) => (word.length > longest.length ? word : longest), '');
}

/**
 * The bottom bar level that is legible: five, four or three destinations.
 *
 * The decision follows the space the labels really get, not the operating system: it measures
 * the rendered longest word of every label in the item's own font, so system text scaling,
 * a narrow window and long translations all count. User text scaling is never limited; when a
 * level would be cramped the caller shows the next one and More lists what it leaves out.
 *
 * Every level is measured against the same container and the same label set, whatever is shown,
 * so the result cannot flip back and forth when the bar changes its own item count.
 */
export function useBottomDestinations(navRef: RefObject<HTMLElement | null>): DestinationId[] {
  const [visible, setVisible] = useState<DestinationId[]>(BOTTOM_LEVELS[0]);

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;

    function measure() {
      const navStyle = getComputedStyle(nav!);
      const container =
        nav!.clientWidth -
        (parseFloat(navStyle.paddingLeft) || 0) -
        (parseFloat(navStyle.paddingRight) || 0);
      const gap = parseFloat(navStyle.columnGap) || 0;
      const item = nav!.querySelector<HTMLElement>('[data-orientation="vertical"]');
      const label = item?.lastElementChild as HTMLElement | null | undefined;
      if (!item || !label || container <= 0) return;
      const style = getComputedStyle(item);
      const padding = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      const widthOf = new Map<string, number>();
      for (const id of BOTTOM_LEVELS[0]) {
        const word = longestWord(DESTINATIONS[id].label);
        const probe = document.createElement('span');
        probe.className = label.className;
        probe.textContent = word;
        probe.setAttribute('aria-hidden', 'true');
        probe.style.cssText =
          'position:absolute;visibility:hidden;white-space:nowrap;hyphens:manual;width:auto;pointer-events:none';
        item.appendChild(probe);
        widthOf.set(id, probe.getBoundingClientRect().width);
        probe.remove();
      }
      const level =
        BOTTOM_LEVELS.find((ids) =>
          fitsFiveDestinations(
            container - gap * (ids.length - 1),
            ids.map((id) => widthOf.get(id) ?? 0),
            padding,
            ids.length,
          ),
        ) ?? BOTTOM_LEVELS[BOTTOM_LEVELS.length - 1];
      setVisible((current) => (current.length === level.length ? current : level));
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
  }, [navRef]);

  return visible;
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

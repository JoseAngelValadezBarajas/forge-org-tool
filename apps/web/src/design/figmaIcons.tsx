import type { SVGProps } from 'react';

/**
 * The icon geometry drawn in Figma `r10szKLgiIPVi2NBmbjTpm` (Icon / Clock, Folder, History, Layers,
 * CheckCircle, Info, Settings, Search, Menu, ChevronRight, ChevronDown, ArrowLeft, ArrowRight, Plus, Edit, Link). The paths are the unmodified SVGs
 * exported from the frames: a 24 unit grid, 1.75 unit round strokes (2 for Search), scaled to the
 * frame size (14, 16, 17, 18, 20 or 22 px).
 *
 * CoreFoundry `forge-icons` 1.3.0 (copied into `@forge-org/ui`) draws different geometry for the same names (for example a
 * rounded Folder and a 1.8 stroke), so those cannot reproduce the frames. Proposal for
 * CoreFoundry (not done here): publish this geometry. Until then the product icons live here.
 */
export type FigmaIconName =
  | 'Clock'
  | 'Folder'
  | 'History'
  | 'Layers'
  | 'CheckCircle'
  | 'Info'
  | 'Settings'
  | 'Search'
  | 'Menu'
  | 'ChevronRight'
  | 'ChevronDown'
  | 'ArrowLeft'
  | 'ArrowRight'
  | 'Edit'
  | 'Link'
  | 'Plus';

const PATHS: Record<Exclude<FigmaIconName, 'Plus'>, string[]> = {
  Clock: [
    'M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z',
    'M12 7V13L16 15',
  ],
  Folder: ['M3 6H10L12 8H21V20H3V6Z'],
  History: [
    'M3 10V4H9M4 8C4.94362 6.15066 6.4976 4.68443 8.39861 3.84978C10.2996 3.01513 12.4307 2.8634 14.4308 3.42029C16.4309 3.97719 18.177 5.20846 19.3731 6.90546C20.5692 8.60246 21.1418 10.6608 20.9939 12.7317C20.8459 14.8026 19.9866 16.7587 18.5614 18.2684C17.1363 19.7782 15.2329 20.7488 13.174 21.0158C11.1151 21.2827 9.02715 20.8296 7.26407 19.7333C5.50099 18.6369 4.17118 16.9647 3.5 15M12 7V13L16 15',
  ],
  Layers: ['M3 12L12 17L21 12M3 16L12 21L21 16M12 3L21 8L12 13L3 8L12 3Z'],
  CheckCircle: [
    'M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z',
    'M8 12L11 15L16 9',
  ],
  Info: [
    'M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z',
    'M12 11V17M12 7H12.01',
  ],
  Settings: [
    'M15 12C15 13.6569 13.6569 15 12 15C10.3431 15 9 13.6569 9 12C9 10.3431 10.3431 9 12 9C13.6569 9 15 10.3431 15 12Z',
    'M20 12C20 16.4183 16.4183 20 12 20C7.58172 20 4 16.4183 4 12C4 7.58172 7.58172 4 12 4C16.4183 4 20 7.58172 20 12Z',
    'M12 2V4M12 20V22M2 12H4M20 12H22M5 5L7 7M17 17L19 19M19 5L17 7M7 17L5 19',
  ],
  Search: [
    'M18 11C18 14.866 14.866 18 11 18C7.13401 18 4 14.866 4 11C4 7.13401 7.13401 4 11 4C14.866 4 18 7.13401 18 11Z',
    'M20 20L16 16',
  ],
  Menu: ['M4 6H20M4 12H20M4 18H20'],
  ChevronRight: ['M9 5L16 12L9 19'],
  ChevronDown: ['M5 9L12 16L19 9'],
  ArrowLeft: ['M20 12H4M11 19L4 12L11 5'],
  ArrowRight: ['M4 12H20M13 19L20 12L13 5'],
  Edit: ['M16 4L20 8L9 19L4 20L5 15L16 4Z', 'M14 6L18 10'],
  Link: [
    'M10 13C10.9346 13.9161 12.1912 14.4293 13.5 14.4293C14.8088 14.4293 16.0654 13.9161 17 13L20 10C20.7221 9.03714 21.0727 7.8461 20.9874 6.64556C20.9021 5.44501 20.3866 4.31552 19.5355 3.46447C18.6845 2.61341 17.555 2.0979 16.3544 2.01258C15.1539 1.92726 13.9629 2.27785 13 3L11 5M14 11C13.0654 10.0839 11.8088 9.57071 10.5 9.57071C9.19124 9.57071 7.93464 10.0839 7 11L4 14C3.27785 14.9629 2.92726 16.1539 3.01258 17.3544C3.0979 18.555 3.61341 19.6845 4.46447 20.5355C5.31552 21.3866 6.44501 21.9021 7.64556 21.9874C8.8461 22.0727 10.0371 21.7221 11 21L13 19',
  ],
};

export interface FigmaIconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: FigmaIconName;
  size?: number;
}

export function FigmaIcon({ name, size = 16, ...rest }: FigmaIconProps) {
  if (name === 'Plus') {
    // Two 2 unit bars on a 20 unit grid (Icon / Plus, 208:740).
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 20 20"
        fill="currentColor"
        aria-hidden="true"
        focusable="false"
        data-icon={name}
        {...rest}
      >
        <rect x="9" y="3" width="2" height="14" rx="1" />
        <rect x="3" y="9" width="14" height="2" rx="1" />
      </svg>
    );
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'Search' ? 2 : 1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-icon={name}
      {...rest}
    >
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

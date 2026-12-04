import type { ReactNode } from 'react';
import {
  CheckCircle,
  Clock,
  Folder,
  History,
  Info,
  Layers,
  Menu,
  Settings,
} from '@corefoundry-labs/forge-icons';
import type { DestinationId } from './destinations';

export function destinationIcons(size = 20): Record<DestinationId, ReactNode> {
  return {
    today: <Clock aria-hidden="true" size={size} />,
    inbox: <Folder aria-hidden="true" size={size} />,
    upcoming: <History aria-hidden="true" size={size} />,
    projects: <Layers aria-hidden="true" size={size} />,
    review: <CheckCircle aria-hidden="true" size={size} />,
    insights: <Info aria-hidden="true" size={size} />,
    more: <Menu aria-hidden="true" size={size} />,
    settings: <Settings aria-hidden="true" size={size} />,
  };
}

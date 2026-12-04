import type { ReactNode } from 'react';
import { FigmaIcon } from '../../design/figmaIcons';
import type { DestinationId } from './destinations';

export function destinationIcons(size = 20): Record<DestinationId, ReactNode> {
  return {
    today: <FigmaIcon name="Clock" size={size} />,
    inbox: <FigmaIcon name="Folder" size={size} />,
    upcoming: <FigmaIcon name="History" size={size} />,
    projects: <FigmaIcon name="Layers" size={size} />,
    review: <FigmaIcon name="CheckCircle" size={size} />,
    insights: <FigmaIcon name="Info" size={size} />,
    more: <FigmaIcon name="Menu" size={size} />,
    settings: <FigmaIcon name="Settings" size={size} />,
  };
}

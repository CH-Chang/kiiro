import type { Channel } from '@kiiro/core';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { usePreferences } from '../../stores/preferences.js';
import { useSignedIn } from '../../stores/session.js';
import { findChannelsByPlace, findVisitedChannels } from './nearby-channel.js';
import { placeNames, usePosition } from './use-position.js';

export function useNearbyChannels(channels: Channel[]) {
  const { source } = useSignedIn();
  const visits = usePreferences((state) => state.visits);
  const position = usePosition();
  const { data: names } = useQuery({ ...placeNames(position), enabled: source === 'server' && Boolean(position) });
  return useMemo(() => {
    const visited = position ? findVisitedChannels(position, visits, channels, 1) : [];
    const listed = position && names ? findChannelsByPlace(names, channels) : [];
    return { nearby: [...new Set([...visited, ...listed])], fromGoogle: listed.length > 0 };
  }, [position, visits, names, channels]);
}

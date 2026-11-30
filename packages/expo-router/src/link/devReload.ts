import { use, useEffect } from 'react';

import { RouteInfoContext } from '../global-state/routeInfoContext';
import { NavigationStateContext } from '../react-navigation/core/NavigationStateContext';
import type { NavigationState, PartialState } from '../react-navigation/native';

const DEV_RELOAD_STATE_KEY = 'expo-router.path';

const modalRouteKeys = new Set<string>();

export function getDevReloadPath(): string | null {
  if (process.env.NODE_ENV !== 'development') {
    return null;
  }
  return globalThis.expo?.getDevReloadState?.(DEV_RELOAD_STATE_KEY) ?? null;
}

/**
 * Marks routes as presented modally, so a reload starts on the last route below them.
 */
export function useDevReloadModalRoutes(routeKeys: string[]) {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') {
      return;
    }
    routeKeys.forEach((key) => modalRouteKeys.add(key));
    return () => routeKeys.forEach((key) => modalRouteKeys.delete(key));
  }, [routeKeys]);
}

export function DevReloadPathRecorder() {
  const { pathnameWithParams } = use(RouteInfoContext);
  const { state } = use(NavigationStateContext);

  useEffect(() => {
    if (!isModalRouteFocused(state)) {
      globalThis.expo?.setDevReloadState?.(DEV_RELOAD_STATE_KEY, pathnameWithParams);
    }
  }, [pathnameWithParams, state]);

  return null;
}

function isModalRouteFocused(state: NavigationState | PartialState<NavigationState> | undefined) {
  while (state) {
    const route = state.routes[state.index ?? state.routes.length - 1];
    if (route?.key != null && modalRouteKeys.has(route.key)) {
      return true;
    }
    state = route?.state;
  }
  return false;
}

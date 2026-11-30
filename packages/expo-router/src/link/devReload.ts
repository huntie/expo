import { use, useEffect } from 'react';

import { RouteInfoContext } from '../global-state/routeInfoContext';

const DEV_RELOAD_STATE_KEY = 'expo-router.path';

export function getDevReloadPath(): string | null {
  if (process.env.NODE_ENV !== 'development') {
    return null;
  }
  return globalThis.expo?.getDevReloadState?.(DEV_RELOAD_STATE_KEY) ?? null;
}

export function DevReloadPathRecorder() {
  const { pathnameWithParams } = use(RouteInfoContext);

  useEffect(() => {
    globalThis.expo?.setDevReloadState?.(DEV_RELOAD_STATE_KEY, pathnameWithParams);
  }, [pathnameWithParams]);

  return null;
}

import { act, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { router } from '../imperative-api';
import { renderRouter } from '../testing-library';

const devReloadState = new Map<string, string>();
const { getDevReloadState, setDevReloadState } = globalThis.expo;

beforeEach(() => {
  process.env.NODE_ENV = 'development';
  devReloadState.clear();
  globalThis.expo.getDevReloadState = (key) => devReloadState.get(key) ?? null;
  globalThis.expo.setDevReloadState = (key, value) => {
    devReloadState.set(key, value);
  };
});

afterEach(() => {
  process.env.NODE_ENV = 'test';
  globalThis.expo.getDevReloadState = getDevReloadState;
  globalThis.expo.setDevReloadState = setDevReloadState;
});

test('a reload keeps the route the app was on', async () => {
  const app = await renderRouter({
    index: () => <Text testID="index" />,
    'profile/[id]': () => <Text testID="profile" />,
  });
  await act(() => router.push('/profile/1?tab=posts'));
  await app.unmount();

  await renderRouter({
    index: () => <Text testID="index" />,
    'profile/[id]': () => <Text testID="profile" />,
  });

  expect(screen).toHavePathnameWithParams('/profile/1?tab=posts');
});

test('a reload keeps the route over the URL the app was launched with', async () => {
  const app = await renderRouter(
    {
      index: () => <Text testID="index" />,
      'profile/[id]': () => <Text testID="profile" />,
    },
    { initialUrl: '/profile/2' }
  );
  await act(() => router.push('/profile/1'));
  await app.unmount();

  await renderRouter(
    {
      index: () => <Text testID="index" />,
      'profile/[id]': () => <Text testID="profile" />,
    },
    { initialUrl: '/profile/2' }
  );

  expect(screen).toHavePathname('/profile/1');
});

test('a reload keeps the route without passing it to +native-intent', async () => {
  const redirectSystemPath = jest.fn(() => '/');
  const app = await renderRouter({
    index: () => <Text testID="index" />,
    'profile/[id]': () => <Text testID="profile" />,
    '+native-intent': { redirectSystemPath },
  });
  await act(() => router.push('/profile/1'));
  await app.unmount();
  redirectSystemPath.mockClear();

  await renderRouter({
    index: () => <Text testID="index" />,
    'profile/[id]': () => <Text testID="profile" />,
    '+native-intent': { redirectSystemPath },
  });

  expect(screen).toHavePathname('/profile/1');
  expect(redirectSystemPath).not.toHaveBeenCalled();
});

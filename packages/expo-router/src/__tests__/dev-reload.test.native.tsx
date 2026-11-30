import { act, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { router } from '../imperative-api';
import { Stack } from '../layouts/Stack';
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

test.each(['modal', 'formSheet', 'pageSheet', 'transparentModal'] as const)(
  'a reload on a %s route starts on the route below it',
  async (presentation) => {
    const routes = {
      _layout: () => (
        <Stack>
          <Stack.Screen name="sheet" options={{ presentation }} />
        </Stack>
      ),
      index: () => <Text testID="index" />,
      profile: () => <Text testID="profile" />,
      sheet: () => <Text testID="sheet" />,
    };
    const app = await renderRouter(routes);
    await act(() => router.push('/profile'));
    await act(() => router.push('/sheet'));
    expect(screen).toHavePathname('/sheet');
    await app.unmount();

    await renderRouter(routes);

    expect(screen).toHavePathname('/profile');
  }
);

test('a reload keeps a route opened after a modal route is dismissed', async () => {
  const routes = {
    _layout: () => (
      <Stack>
        <Stack.Screen name="sheet" options={{ presentation: 'formSheet' }} />
      </Stack>
    ),
    index: () => <Text testID="index" />,
    profile: () => <Text testID="profile" />,
    sheet: () => <Text testID="sheet" />,
  };
  const app = await renderRouter(routes);
  await act(() => router.push('/sheet'));
  await act(() => router.back());
  await act(() => router.push('/profile'));
  await app.unmount();

  await renderRouter(routes);

  expect(screen).toHavePathname('/profile');
});

test('a reload on a route inside a modal route starts on the route below the modal', async () => {
  const routes = {
    _layout: () => (
      <Stack>
        <Stack.Screen name="sheet" options={{ presentation: 'formSheet' }} />
      </Stack>
    ),
    index: () => <Text testID="index" />,
    'sheet/_layout': () => <Stack />,
    'sheet/index': () => <Text testID="sheet" />,
    'sheet/details': () => <Text testID="details" />,
  };
  const app = await renderRouter(routes);
  await act(() => router.push('/sheet'));
  await act(() => router.push('/sheet/details'));
  expect(screen).toHavePathname('/sheet/details');
  await app.unmount();

  await renderRouter(routes);

  expect(screen).toHavePathname('/');
});

test.each(['fullScreenModal', 'containedModal'] as const)(
  'a reload keeps a %s route',
  async (presentation) => {
    const routes = {
      _layout: () => (
        <Stack>
          <Stack.Screen name="sheet" options={{ presentation }} />
        </Stack>
      ),
      index: () => <Text testID="index" />,
      sheet: () => <Text testID="sheet" />,
    };
    const app = await renderRouter(routes);
    await act(() => router.push('/sheet'));
    await app.unmount();

    await renderRouter(routes);

    expect(screen).toHavePathname('/sheet');
  }
);

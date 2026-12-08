import { QueryClient, skipToken } from '@tanstack/react-query';
import { Share } from 'react-native';
import { apiClient } from '@/api/client/api-client';
import { qrFiles } from '@/lib/native/qr-files';
import { getQrCodes, qrListPath } from '@/features/qr-codes/api/qr-codes.api';
import {
  getQrImage,
  qrDownloadPath,
} from '@/features/qr-codes/api/qr-download.api';
import {
  copyVerifiedLink,
  shareVerifiedLink,
} from '@/features/qr-codes/hooks/useQrActions';
import { qrListOptions } from '@/features/qr-codes/hooks/useQrCodes';
import { qrPreviewOptions } from '@/features/qr-codes/hooks/useQrPreview';
import {
  qrFiltersSchema,
  qrListLimit,
  qrListSchema,
} from '@/features/qr-codes/schemas/qr-codes.schema';
import { groupQrCodes } from '@/features/qr-codes/utils/qr-groups';
import {
  qrFilename,
  qrSafeWebUrl,
  validateQrAsset,
} from '@/features/qr-codes/utils/qr-assets';

jest.mock('lucide-react-native', () => ({}));
jest.mock('@/components/feedback/AppToast', () => ({
  showAppToast: jest.fn(),
}));
jest.mock('@/lib/native/qr-files', () => ({
  qrFiles: jest.fn(),
  nativeFileRequestId: () => 'image-request',
}));

const scope = {
  sessionId: 'session',
  userId: 'user',
  companyId: 'company',
  organizationId: 'organization',
  timezone: 'Asia/Kolkata',
  permissions: ['links:read', 'reports:read'],
};
const getToken = async () => 'mock-token';
const shortUrl =
  'https://scan.example.test/r/harbor-123?preview=example%20value';
const destination = 'https://example.com/demo/harbor';
const row = qrListSchema.parse({
  items: [
    {
      id: 'qr_1',
      storeId: 'store-a',
      storeName: 'Harbor',
      city: null,
      storeActive: true,
      channelId: 'channel-db-id',
      channel: 'custom_channel',
      channelName: 'Custom poster',
      channelIcon: 'unrecognized-icon',
      channelAccent: '#123456',
      slug: 'harbor-123',
      shortUrl,
      destinationUrl: destination,
      status: 'ACTIVE',
      isDemoDestination: true,
    },
  ],
}).items[0];
const pngHeader = 'iVBORw0KGgoAAAANSUhEUgAAABYAAAAW';
const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 25 25" shape-rendering="crispEdges"><path fill="#ffffff" d="M0 0h25v25H0z"/><path stroke="#000000" d="M2 2.5h6m2 0h1"/></svg>\n';

function mockFiles() {
  const files = {
    canSaveFiles: true,
    copyText: jest.fn().mockResolvedValue(undefined),
    fetchFile: jest.fn(),
    saveFile: jest.fn().mockResolvedValue(undefined),
    cancelFetch: jest.fn(),
    cancelSave: jest.fn(),
  };
  jest.mocked(qrFiles).mockReturnValue(files);
  return files;
}

afterEach(() => {
  jest.restoreAllMocks();
  jest.mocked(qrFiles).mockReset();
});

test('validates the bounded list, status and actual nullable fields', () => {
  expect(qrListSchema.parse({ items: [row] }).items[0]).toEqual(row);
  expect(qrListSchema.parse({ items: [] }).items).toEqual([]);
  expect(
    qrListSchema.safeParse({
      items: Array.from({ length: qrListLimit + 1 }, () => row),
    }).success,
  ).toBe(false);
  for (const invalid of [
    { ...row, status: 'UNKNOWN' },
    { ...row, storeActive: null },
    { ...row, destinationUrl: null },
    { ...row, city: undefined },
  ]) {
    expect(qrListSchema.safeParse({ items: [invalid] }).success).toBe(false);
  }
});

test('groups by store ID without dropping distinct archived and paused records or duplicated names', () => {
  const archived = {
    ...row,
    id: 'qr_2',
    status: 'ARCHIVED' as const,
    channelId: 'historic',
  };
  const paused = {
    ...row,
    id: 'qr_3',
    storeId: 'store-b',
    status: 'PAUSED' as const,
    storeActive: false,
  };
  expect(groupQrCodes([row, paused, archived, row])).toEqual([
    {
      id: 'store-a',
      name: 'Harbor',
      city: null,
      active: true,
      codes: [row, archived],
    },
    {
      id: 'store-b',
      name: 'Harbor',
      city: null,
      active: false,
      codes: [paused],
    },
  ]);
});

test('serializes the channel database ID and only the supported list parameters', () => {
  expect(
    qrListPath({
      search: '  Harbor & Bay ',
      channelId: 'id + &',
      storeId: 'store-a',
    }),
  ).toBe(
    '/qr-codes?limit=200&search=Harbor+%26+Bay&channelId=id+%2B+%26&storeId=store-a',
  );
  expect(qrListPath({})).toBe('/qr-codes?limit=200');
  expect(() => qrListPath({ limit: 201 })).toThrow();
  expect(() => qrListPath({ search: 'x'.repeat(81) })).toThrow();
});

test('routes JSON requests through bearer transport and rejects wrong-filter records', async () => {
  const get = jest.spyOn(apiClient, 'get').mockResolvedValue({ items: [row] });
  const signal = new AbortController().signal;
  await expect(
    getQrCodes(
      qrFiltersSchema.parse({ channelId: row.channelId }),
      getToken,
      signal,
    ),
  ).resolves.toEqual([row]);
  expect(get.mock.calls[0][1]?.signal?.aborted).toBe(false);
  await expect(get.mock.calls[0][1]?.authTokenProvider?.()).resolves.toBe(
    'mock-token',
  );
  await expect(
    getQrCodes(
      qrFiltersSchema.parse({ channelId: 'another' }),
      getToken,
      signal,
    ),
  ).rejects.toThrow();
});

test('scopes list and preview queries by user, company and exact selection', () => {
  const first = qrListOptions(scope, {}, getToken);
  expect(first).toMatchObject({
    queryKey: [
      'workspace',
      'user',
      'company',
      'qr-codes',
      'list',
      { search: '', limit: 200 },
    ],
    staleTime: 120_000,
    gcTime: 900_000,
  });
  expect(
    qrListOptions({ ...scope, userId: 'second' }, {}, getToken).queryKey,
  ).not.toEqual(first.queryKey);
  expect(
    qrListOptions({ ...scope, companyId: 'another' }, {}, getToken).queryKey,
  ).not.toEqual(first.queryKey);
  expect(
    qrListOptions(scope, { channelId: row.channelId }, getToken).queryKey,
  ).not.toEqual(first.queryKey);
  expect(
    qrListOptions(scope, { search: 'Harbor' }, getToken).queryKey,
  ).not.toEqual(first.queryKey);
  expect(qrListOptions(undefined, {}, getToken).queryFn).toBe(skipToken);
  expect(
    qrListOptions({ ...scope, permissions: ['reports:read'] }, {}, getToken)
      .queryFn,
  ).toBe(skipToken);
  expect(qrListOptions(scope, null, getToken).queryFn).toBe(skipToken);
  expect(qrListOptions(scope, { limit: 201 }, getToken).queryFn).toBe(
    skipToken,
  );
  expect(qrPreviewOptions(scope, row.id, true, getToken).gcTime).toBe(0);
  expect(qrPreviewOptions(scope, '../private', true, getToken).queryFn).toBe(
    skipToken,
  );
});

test('uses only the authorized QR asset endpoint for PNG previews and SVG downloads', async () => {
  const native = mockFiles();
  native.fetchFile.mockResolvedValueOnce({
    status: 200,
    contentType: 'image/png',
    body: pngHeader,
  });
  native.fetchFile.mockResolvedValueOnce({
    status: 200,
    contentType: 'image/svg+xml',
    body: svg,
  });
  const signal = new AbortController().signal;
  await expect(getQrImage(row.id, 'png', getToken, signal, true)).resolves.toBe(
    pngHeader,
  );
  await expect(getQrImage(row.id, 'svg', getToken, signal)).resolves.toBe(svg);
  expect(native.fetchFile.mock.calls.map(call => call[1])).toEqual([
    expect.stringMatching(
      /\/api\/v1\/qr-codes\/qr_1\/download\?format=png&preview=1$/,
    ),
    expect.stringMatching(/\/api\/v1\/qr-codes\/qr_1\/download\?format=svg$/),
  ]);
  expect(native.fetchFile.mock.calls[0][2]).toBe('mock-token');
  expect(() => qrDownloadPath('../qr', 'svg')).toThrow();
});

test('rejects redirects, structured denials, JSON images and active SVG content', async () => {
  const native = mockFiles();
  const signal = new AbortController().signal;
  native.fetchFile
    .mockResolvedValueOnce({ status: 302, contentType: 'text/html' })
    .mockResolvedValueOnce({
      status: 403,
      contentType: 'application/json',
      errorBody: JSON.stringify({
        error: { code: 'UNAUTHORIZED', message: 'Denied', requestId: 'mock' },
      }),
    })
    .mockResolvedValueOnce({
      status: 200,
      contentType: 'application/json',
      body: '{}',
    });
  await expect(
    getQrImage(row.id, 'png', getToken, signal),
  ).rejects.toMatchObject({ status: 302 });
  await expect(
    getQrImage(row.id, 'png', getToken, signal),
  ).rejects.toMatchObject({ status: 403, code: 'UNAUTHORIZED' });
  await expect(getQrImage(row.id, 'png', getToken, signal)).rejects.toThrow();
  expect(() =>
    validateQrAsset(
      svg.replace('</svg>', '<script>active()</script></svg>'),
      'svg',
    ),
  ).toThrow();
  expect(() =>
    validateQrAsset(
      svg.replace('<path fill=', '<path onload="active()" fill='),
      'svg',
    ),
  ).toThrow();
  expect(() => validateQrAsset('<html>sign in</html>', 'png')).toThrow();
  expect(native.saveFile).not.toHaveBeenCalled();
  expect(qrFilename('../Ghãnsoli', '/..//Custom QR?', 'png')).toBe(
    'storescan-ghansoli-custom-qr.png',
  );
});

test('cancels an image download through the native bridge', async () => {
  const files = mockFiles();
  let notifyStarted: () => void = () => {};
  const started = new Promise<void>(resolve => {
    notifyStarted = resolve;
  });
  let reject: (error: Error) => void = () => {};
  files.fetchFile.mockImplementation(
    () =>
      new Promise((_resolve, fail) => {
        reject = fail;
        notifyStarted();
      }),
  );
  files.cancelFetch.mockImplementation(() =>
    reject(Object.assign(new Error('Cancelled'), { code: 'CANCELLED' })),
  );
  const controller = new AbortController();
  const work = getQrImage(row.id, 'png', getToken, controller.signal);
  await started;
  controller.abort();
  await expect(work).rejects.toMatchObject({ code: 'CANCELLED' });
  expect(files.cancelFetch).toHaveBeenCalledWith('image-request');
});

test('copies complete verified values and shares only the original short URL', async () => {
  const native = mockFiles();
  const share = jest
    .spyOn(Share, 'share')
    .mockResolvedValue({
      action: Share.dismissedAction,
      activityType: undefined,
    });
  await copyVerifiedLink(shortUrl);
  await copyVerifiedLink(destination);
  expect(native.copyText.mock.calls).toEqual([[shortUrl], [destination]]);
  await expect(shareVerifiedLink(shortUrl)).resolves.toEqual({
    action: Share.dismissedAction,
    activityType: undefined,
  });
  expect(share).toHaveBeenCalledWith({ message: shortUrl });
  native.copyText.mockRejectedValueOnce(new Error('Clipboard unavailable'));
  await expect(copyVerifiedLink(shortUrl)).rejects.toThrow(
    'Clipboard unavailable',
  );
  for (const invalid of [
    ['javascript', 'alert(1)'].join(':'),
    'file:///tmp/private',
    'intent://settings',
    'https://test:user@example.com',
    'https://example.com/white space',
  ]) {
    expect(qrSafeWebUrl(invalid)).toBeUndefined();
  }
});

test('keeps list and preview caches in the shared protected workspace prefix', () => {
  const client = new QueryClient();
  const list = qrListOptions(scope, {}, getToken).queryKey;
  const preview = qrPreviewOptions(scope, row.id, true, getToken).queryKey;
  client.setQueryData(list, [row]);
  client.setQueryData(preview, pngHeader);
  client.removeQueries({ queryKey: ['workspace'] });
  expect(client.getQueryData(list)).toBeUndefined();
  expect(client.getQueryData(preview)).toBeUndefined();
  client.clear();
});

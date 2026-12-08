import type { QrFormat } from '../schemas/qr-codes.schema';

export const qrContentTypes = {
  png: 'image/png',
  svg: 'image/svg+xml',
} as const;

export const qrAssetLimit = 512 * 1024;

export function qrSafeWebUrl(value: string) {
  const host =
    /^https?:\/\/(?:\[[0-9a-f:.]+\]|[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?)(?::(\d{1,5}))?(?=[/?#]|$)/i.exec(
      value,
    );
  if (!host || Number(host[1]) > 65535 || value.includes('\\'))
    return undefined;
  return Array.from(value).every(
    char => char.charCodeAt(0) > 32 && char.charCodeAt(0) !== 127,
  )
    ? value
    : undefined;
}

export function qrFilename(
  storeName: string,
  channelName: string,
  format: QrFormat,
) {
  const segment = (value: string, fallback: string) =>
    value
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36)
      .replace(/-+$/g, '') || fallback;
  return `storescan-${segment(storeName, 'store')}-${segment(
    channelName,
    'channel',
  )}.${format}`;
}

const qrSvg =
  /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="512" height="512" viewBox="0 0 \d{1,3} \d{1,3}" shape-rendering="crispEdges"><path fill="#ffffff" d="M0 0h\d{1,3}v\d{1,3}H0z"\/><path stroke="#000000" d="[Mmh0-9. ]+"\/><\/svg>\s*$/;

export function validateQrAsset(body: string, format: QrFormat) {
  const valid =
    format === 'png'
      ? body.startsWith('iVBORw0KGgoAAAANSUhEUg') &&
        body.length <= Math.ceil(qrAssetLimit / 3) * 4
      : body.length <= qrAssetLimit && qrSvg.test(body);
  if (!valid) throw new Error('The server returned an unreadable QR image');
  return body;
}

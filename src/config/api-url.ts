const apiRootPattern =
  /^https:\/\/([A-Za-z0-9.-]+)(?::([1-9]\d{0,4}))?\/api\/v1\/?$/;
const dnsLabel = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

function hasControlCharacter(value: string, includeSpace = false) {
  return Array.from(value).some(char => {
    const code = char.charCodeAt(0);
    return code < 32 || code === 127 || (includeSpace && code === 32);
  });
}

export function normalizeApiBaseUrl(value: string, production = false) {
  const match = apiRootPattern.exec(value);
  if (!match || match[0] !== value || Number(match[2]) > 65535) return '';
  const host = match[1].toLowerCase();
  if (host.length > 253 || !host.split('.').every(label => dnsLabel.test(label))) {
    return '';
  }
  if (
    production &&
    (!host.includes('.') ||
      /^(?:\d+\.)+\d+$/.test(host) ||
      /(?:^|\.)(?:localhost|local|test|invalid|example)$/.test(host) ||
      /(?:^|\.)(?:ngrok[^.]*|trycloudflare\.com|loca\.lt|localhost\.run)(?:\.|$)/.test(
        host,
      ))
  ) {
    return '';
  }
  return value.replace(/\/$/, '');
}

export function buildApiUrl(baseUrl: string, path: string) {
  const base = normalizeApiBaseUrl(baseUrl);
  const [pathname] = path.split('?');
  if (
    !base ||
    !/^\/(?:[\w.!'()*~%-]+\/)*[\w.!'()*~%-]+$/.test(pathname) ||
    /^\/api\/v1(?:\/|$)/.test(pathname) ||
    /[#\\]/u.test(path) ||
    hasControlCharacter(path, true)
  ) {
    return undefined;
  }
  try {
    for (const part of pathname.slice(1).split('/')) {
      const segment = decodeURIComponent(part);
      if (
        segment === '.' ||
        segment === '..' ||
        /[/\\]|%(?:25|2e|2f|5c)/iu.test(segment) ||
        hasControlCharacter(segment)
      ) {
        return undefined;
      }
    }
  } catch {
    return undefined;
  }
  return `${base}${path}`;
}

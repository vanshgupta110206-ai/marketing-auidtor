import dns from 'node:dns/promises';
import {
  isBlockedHostname,
  isPrivateOrReservedIp,
  validateAndNormalizeUrl,
} from '../shared/urlValidation';

export interface SafeFetchResult {
  url: string;
  finalUrl: string;
  statusCode: number;
  contentType: string;
  body: string;
  responseTimeMs: number;
  redirected: boolean;
}

const MAX_REDIRECTS = 4;
const DEFAULT_TIMEOUT_MS = 12000;
const DEFAULT_MAX_BYTES = 2 * 1024 * 1024; // 2 MB cap

export async function assertHostnameIsPublic(hostname: string): Promise<string[]> {
  if (isBlockedHostname(hostname)) {
    throw new Error('Blocked destination: local, private, or internal network addresses are not permitted.');
  }

  // If IP literal was supplied directly, it already passed isBlockedHostname
  const cleaned = hostname.replace(/^\[|\]$/g, '');
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(cleaned) || cleaned.includes(':')) {
    if (isPrivateOrReservedIp(cleaned)) {
      throw new Error('Blocked destination IP address.');
    }
    return [cleaned];
  }

  let records: Array<{ address: string; family: number }>;
  try {
    const dnsTimeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('DNS_TIMEOUT')), 5000),
    );
    records = await Promise.race([
      dns.lookup(cleaned, { all: true, verbatim: true }),
      dnsTimeout,
    ]);
  } catch (err) {
    if (err instanceof Error && err.message === 'DNS_TIMEOUT') {
      throw new Error(`DNS lookup timed out while trying to reach ${cleaned}. Please try again or preview the Sample Audit.`);
    }
    throw new Error(`Could not resolve DNS records for ${cleaned}. Please check the domain spelling.`);
  }

  if (!records || records.length === 0) {
    throw new Error(`No public DNS records found for ${cleaned}.`);
  }

  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error('Blocked destination: domain resolves to a private or reserved network address.');
    }
  }

  return records.map((r) => r.address);
}

async function readResponseWithLimit(response: Response, maxBytes: number): Promise<string> {
  if (!response.body) {
    const text = await response.text();
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
      return text.slice(0, maxBytes);
    }
    return text;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        const remaining = maxBytes - (totalBytes - value.byteLength);
        if (remaining > 0) {
          chunks.push(value.subarray(0, remaining));
        }
        await reader.cancel();
        break;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8');
}

export async function safeFetchText(
  rawUrl: string,
  options: {
    timeoutMs?: number;
    maxBytes?: number;
    method?: 'GET' | 'HEAD';
    accept?: string;
  } = {},
): Promise<SafeFetchResult> {
  const validation = validateAndNormalizeUrl(rawUrl);
  if (!validation.valid || !validation.normalizedUrl) {
    throw new Error(validation.error || 'Invalid URL.');
  }

  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
  const method = options.method ?? 'GET';
  const accept =
    options.accept ?? 'text/html,application/xhtml+xml,application/xml;q=0.9,text/plain;q=0.8,*/*;q=0.5';

  let currentUrl = validation.normalizedUrl;
  let redirected = false;
  const startedAt = Date.now();

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const parsed = new URL(currentUrl);
    await assertHostnameIsPublic(parsed.hostname);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let response: Response;
    try {
      response = await fetch(currentUrl, {
        method,
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (compatible; DWDMarketingAuditor/1.0; +https://digitallywelldone.com)',
          Accept: accept,
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });
    } catch (err) {
      clearTimeout(timer);
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error(`Request timed out after ${Math.round(timeoutMs / 1000)} seconds while reaching ${parsed.hostname}.`);
      }
      throw new Error(`Could not connect to ${parsed.hostname}. The site may be offline or blocking automated requests.`);
    }

    // Handle redirects manually so every target hop is validated against SSRF rules
    if (response.status >= 300 && response.status < 400) {
      clearTimeout(timer);
      const location = response.headers.get('location');
      if (!location) {
        throw new Error(`Received redirect (${response.status}) without a valid destination header.`);
      }
      let nextUrl: string;
      try {
        nextUrl = new URL(location, currentUrl).toString();
      } catch {
        throw new Error('Website returned an invalid redirect destination.');
      }
      const nextCheck = validateAndNormalizeUrl(nextUrl);
      if (!nextCheck.valid || !nextCheck.normalizedUrl) {
        throw new Error('Redirect target was blocked because it is not a safe public URL.');
      }
      currentUrl = nextCheck.normalizedUrl;
      redirected = true;
      continue;
    }

    try {
      const contentType = response.headers.get('content-type') || '';
      const body = method === 'HEAD' ? '' : await readResponseWithLimit(response, maxBytes);
      return {
        url: validation.normalizedUrl,
        finalUrl: currentUrl,
        statusCode: response.status,
        contentType,
        body,
        responseTimeMs: Date.now() - startedAt,
        redirected,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error('Too many redirects encountered while fetching the website.');
}

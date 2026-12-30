export interface UrlValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  hostname?: string;
  error?: string;
}

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata.goog',
  '0.0.0.0',
]);

export function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.trim().toLowerCase().replace(/^\[|\]$/g, '');

  // Check IPv4-mapped IPv6 addresses like ::ffff:127.0.0.1
  const mappedMatch = normalized.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mappedMatch) {
    return isPrivateOrReservedIpv4(mappedMatch[1]);
  }

  // IPv4 literal
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(normalized)) {
    return isPrivateOrReservedIpv4(normalized);
  }

  // IPv6 literals
  if (normalized.includes(':')) {
    if (normalized === '::1' || normalized === '::' || normalized === '0:0:0:0:0:0:0:1' || normalized === '0:0:0:0:0:0:0:0') {
      return true;
    }
    // Unique local addresses fc00::/7 (fc.. or fd..)
    if (/^f[cd][0-9a-f]{2}:/.test(normalized) || normalized === 'fc00::' || normalized === 'fd00::') {
      return true;
    }
    // Link-local fe80::/10 (fe8., fe9., fea., feb.)
    if (/^fe[89ab][0-9a-f]:/.test(normalized)) {
      return true;
    }
    // Multicast ff00::/8
    if (/^ff[0-9a-f]{2}:/.test(normalized)) {
      return true;
    }
    // Documentation 2001:db8::/32
    if (normalized.startsWith('2001:db8:') || normalized.startsWith('2001:0db8:')) {
      return true;
    }
    return false;
  }

  return false;
}

function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split('.').map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;

  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8 private
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 private
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 private
  if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 0 && parts[2] === 2) return true; // TEST-NET-1
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmarking
  if (a === 198 && b === 51 && parts[2] === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && parts[2] === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // multicast & reserved

  return false;
}

export function isBlockedHostname(hostname: string): boolean {
  const lower = hostname.trim().toLowerCase().replace(/\.$/, '').replace(/^\[|\]$/g, '');
  if (!lower) return true;
  if (BLOCKED_HOSTNAMES.has(lower)) return true;
  if (lower.endsWith('.localhost') || lower.endsWith('.local') || lower.endsWith('.internal')) {
    return true;
  }
  if (isPrivateOrReservedIp(lower)) return true;
  return false;
}

export function validateAndNormalizeUrl(rawInput: string): UrlValidationResult {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter a website URL to start your audit.' };
  }

  // Disallow dangerous schemes explicitly before prepending https://
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return { valid: false, error: 'Only public http:// and https:// website URLs are supported.' };
  }

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { valid: false, error: 'Please enter a valid website address (for example, https://example.com).' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, error: 'Only http:// and https:// URLs can be audited.' };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, error: 'URLs containing embedded credentials are not allowed.' };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (isBlockedHostname(hostname)) {
    return { valid: false, error: 'Local, private, and internal network addresses cannot be audited.' };
  }

  // Must look like a domain name with a dot (unless public IP literal)
  const isIpv4 = /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);
  const isIpv6 = hostname.includes(':');
  if (!isIpv4 && !isIpv6) {
    if (!hostname.includes('.') || hostname.startsWith('.') || hostname.endsWith('.')) {
      return { valid: false, error: 'Please enter a complete domain name (for example, digitallywelldone.com).' };
    }
    const labels = hostname.split('.');
    if (labels.some((l) => !l || l.length > 63 || !/^[a-z0-9-]+$/i.test(l))) {
      return { valid: false, error: 'The domain name contains invalid characters.' };
    }
    const tld = labels[labels.length - 1];
    if (tld.length < 2) {
      return { valid: false, error: 'Please enter a valid top-level domain (for example, .com or .co.uk).' };
    }
  }

  // Strip fragment for canonical audit target
  parsed.hash = '';

  // Remove non-standard ports only if someone tries risky internal service ports? Keep standard web ports safe.
  if (parsed.port && !['80', '443', '8080', '8443'].includes(parsed.port)) {
    return { valid: false, error: 'Custom network ports are not supported. Use a standard web URL (port 80 or 443).' };
  }

  return {
    valid: true,
    normalizedUrl: parsed.toString(),
    hostname,
  };
}

export function extractDomainLabel(urlString: string): string {
  try {
    return new URL(urlString).hostname.replace(/^www\./i, '');
  } catch {
    return urlString;
  }
}

export function isSafeExternalHref(urlString: string): boolean {
  try {
    const parsed = new URL(urlString);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

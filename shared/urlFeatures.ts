import type { UrlFeatures } from './types.ts';

export const FEATURE_ORDER: Array<keyof UrlFeatures> = [
  'urlLength',
  'domainLength',
  'pathLength',
  'queryLength',
  'numDots',
  'numSubdomains',
  'numHyphens',
  'numSpecialChars',
  'numDigits',
  'numSlashes',
  'usesHttps',
  'hasIpAddress',
  'isShortener',
  'hasSuspiciousKeywords',
  'hasAtSymbol',
  'hasDoubleSlashInPath',
  'hasPunycode',
  'digitRatio',
  'hostnameEntropy',
  'hasNonStandardPort',
  'hasSuspiciousTld',
];

export const FEATURE_LABELS: Record<keyof UrlFeatures, string> = {
  urlLength: 'URL Length',
  domainLength: 'Domain Length',
  pathLength: 'Path Length',
  queryLength: 'Query Length',
  numDots: 'Dots Count',
  numSubdomains: 'Subdomains',
  numHyphens: 'Hyphens',
  numSpecialChars: 'Special Characters',
  numDigits: 'Digit Count',
  numSlashes: 'Slash Count',
  usesHttps: 'HTTPS Protocol',
  hasIpAddress: 'IP Address Host',
  isShortener: 'URL Shortener',
  hasSuspiciousKeywords: 'Suspicious Keywords',
  hasAtSymbol: 'Contains @ Symbol',
  hasDoubleSlashInPath: 'Double Slash in Path',
  hasPunycode: 'Punycode (xn--)',
  digitRatio: 'Digit Ratio',
  hostnameEntropy: 'Hostname Entropy',
  hasNonStandardPort: 'Non-Standard Port',
  hasSuspiciousTld: 'High-Abuse TLD',
};

const SHORTENER_DOMAINS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'buff.ly',
  'adf.ly',
  'rb.gy',
  'shorturl.at',
  'cutt.ly',
  'tiny.cc',
  'rebrand.ly',
  'bl.ink',
]);

const SUSPICIOUS_KEYWORDS = [
  'login',
  'signin',
  'sign-in',
  'verify',
  'verification',
  'update',
  'secure',
  'account',
  'banking',
  'bank',
  'paypal',
  'password',
  'credential',
  'confirm',
  'suspended',
  'unlock',
  'wallet',
  'crypto',
  'recover',
  'reset',
  'auth',
  'webscr',
  'invoice',
  'billing',
  'claim',
  'prize',
  'gift',
  'urgent',
  'expire',
  'bonus',
  'support',
  'alert',
  'office365',
  'icloud',
];

const SUSPICIOUS_TLDS = new Set([
  'xyz',
  'top',
  'tk',
  'ml',
  'ga',
  'cf',
  'gq',
  'buzz',
  'click',
  'link',
  'work',
  'zip',
  'mov',
  'rest',
  'country',
  'stream',
  'kim',
  'men',
  'support',
  'info',
]);

const MULTIPART_TLDS = new Set([
  'co.uk',
  'org.uk',
  'ac.uk',
  'gov.uk',
  'com.au',
  'net.au',
  'co.in',
  'org.in',
  'gov.in',
  'ac.in',
  'co.jp',
  'com.br',
]);

function shannonEntropy(value: string): number {
  if (!value) return 0;
  const freq = new Map<string, number>();
  for (const ch of value) {
    freq.set(ch, (freq.get(ch) ?? 0) + 1);
  }
  let entropy = 0;
  const len = value.length;
  for (const count of freq.values()) {
    const p = count / len;
    entropy -= p * Math.log2(p);
  }
  return Number(entropy.toFixed(4));
}

function isIpv4OrIpv6(host: string): boolean {
  if (!host) return false;
  const cleanHost = host.replace(/^\[|\]$/g, '');
  const ipv4Regex = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;
  if (ipv4Regex.test(cleanHost)) return true;
  if (cleanHost.includes(':') && /^[0-9a-fA-F:]+$/.test(cleanHost)) return true;
  return false;
}

function countSubdomains(host: string): number {
  if (!host || isIpv4OrIpv6(host)) return 0;
  const parts = host.toLowerCase().split('.').filter(Boolean);
  if (parts.length <= 2) return 0;
  const lastTwo = `${parts[parts.length - 2]}.${parts[parts.length - 1]}`;
  const baseParts = MULTIPART_TLDS.has(lastTwo) ? 3 : 2;
  return Math.max(0, parts.length - baseParts);
}

/**
 * Validates and normalizes user-submitted URLs without ever fetching or opening them.
 * Blocks dangerous non-web schemes such as javascript:, data:, file:, vbscript:.
 */
export function normalizeAndValidateUrl(rawInput: string): {
  valid: boolean;
  normalizedUrl?: string;
  parsed?: URL;
  error?: string;
} {
  if (typeof rawInput !== 'string') {
    return { valid: false, error: 'Please enter a website URL.' };
  }

  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { valid: false, error: 'URL cannot be empty. Enter a website address to scan.' };
  }

  if (trimmed.length > 2048) {
    return { valid: false, error: 'URL is too long (maximum 2,048 characters).' };
  }

  if (/\s/.test(trimmed)) {
    return { valid: false, error: 'URL cannot contain spaces. Check the address and try again.' };
  }

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('file:') ||
    lower.startsWith('ftp:')
  ) {
    return {
      valid: false,
      error: 'Only http:// and https:// web URLs are supported for screening.',
    };
  }

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return {
      valid: false,
      error: 'Invalid URL format. Example: https://www.example.com',
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      valid: false,
      error: 'Only http:// and https:// web URLs are supported.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (!host) {
    return { valid: false, error: 'URL must include a valid domain name or IP address.' };
  }

  if (!isIpv4OrIpv6(host) && (!host.includes('.') || host.startsWith('.') || host.endsWith('.'))) {
    return {
      valid: false,
      error: 'Please enter a complete domain name (e.g., https://www.wikipedia.org).',
    };
  }

  return {
    valid: true,
    normalizedUrl: candidate,
    parsed,
  };
}

/**
 * Extracts lexical and structural URL features.
 * Kept strictly identical to ml_service/feature_extraction.py so training and inference match.
 */
export function extractUrlFeatures(normalizedUrl: string, parsedUrl?: URL): UrlFeatures {
  const url = parsedUrl ?? new URL(normalizedUrl);
  const full = normalizedUrl.toLowerCase();
  const hostname = url.hostname.toLowerCase();
  const pathname = url.pathname || '';
  const search = url.search || '';
  const pathAndQuery = `${pathname}${search}`.toLowerCase();

  const urlLength = normalizedUrl.length;
  const domainLength = hostname.length;
  const pathLength = pathname.length;
  const queryLength = search.length;
  const numDots = (normalizedUrl.match(/\./g) ?? []).length;
  const numSubdomains = countSubdomains(hostname);
  const numHyphens = (normalizedUrl.match(/-/g) ?? []).length;
  const numSpecialChars = (normalizedUrl.match(/[@?=&#%!~$+,;:*]/g) ?? []).length;
  const numDigits = (normalizedUrl.match(/\d/g) ?? []).length;
  const numSlashes = (normalizedUrl.match(/\//g) ?? []).length;
  const usesHttps: 0 | 1 = url.protocol === 'https:' ? 1 : 0;
  const hasIpAddress: 0 | 1 = isIpv4OrIpv6(hostname) ? 1 : 0;

  const bareHost = hostname.startsWith('www.') ? hostname.slice(4) : hostname;
  const isShortener: 0 | 1 = SHORTENER_DOMAINS.has(bareHost) ? 1 : 0;

  let keywordCount = 0;
  const haystack = `${hostname}${pathAndQuery}`;
  for (const kw of SUSPICIOUS_KEYWORDS) {
    if (haystack.includes(kw)) {
      keywordCount += 1;
    }
  }

  const hasAtSymbol: 0 | 1 = normalizedUrl.includes('@') ? 1 : 0;
  const afterProtocol = normalizedUrl.slice(normalizedUrl.indexOf('://') + 3);
  const slashIdx = afterProtocol.indexOf('/');
  const hasDoubleSlashInPath: 0 | 1 =
    slashIdx !== -1 && afterProtocol.slice(slashIdx).includes('//') ? 1 : 0;
  const hasPunycode: 0 | 1 = hostname.includes('xn--') ? 1 : 0;
  const digitRatio = urlLength > 0 ? Number((numDigits / urlLength).toFixed(4)) : 0;
  const hostnameEntropy = shannonEntropy(hostname.replace(/^www\./, ''));
  const hasNonStandardPort: 0 | 1 =
    url.port !== '' && url.port !== '80' && url.port !== '443' ? 1 : 0;

  const tld = !hasIpAddress ? hostname.split('.').pop() ?? '' : '';
  const hasSuspiciousTld: 0 | 1 = SUSPICIOUS_TLDS.has(tld) ? 1 : 0;

  return {
    urlLength,
    domainLength,
    pathLength,
    queryLength,
    numDots,
    numSubdomains,
    numHyphens,
    numSpecialChars,
    numDigits,
    numSlashes,
    usesHttps,
    hasIpAddress,
    isShortener,
    hasSuspiciousKeywords: keywordCount,
    hasAtSymbol,
    hasDoubleSlashInPath,
    hasPunycode,
    digitRatio,
    hostnameEntropy,
    hasNonStandardPort,
    hasSuspiciousTld,
  };
}

export function featureObjectToVector(features: UrlFeatures): number[] {
  return FEATURE_ORDER.map((key) => features[key]);
}

/**
 * Generates human-readable explanations strictly from extracted URL features.
 */
export function buildIndicators(features: UrlFeatures, isPhishing: boolean): string[] {
  const indicators: string[] = [];

  if (features.hasIpAddress === 1) {
    indicators.push('Uses a raw IP address instead of a registered domain name.');
  }
  if (features.usesHttps === 0) {
    indicators.push('Uses unencrypted HTTP rather than HTTPS.');
  }
  if (features.hasAtSymbol === 1) {
    indicators.push('Contains an "@" symbol, which can obscure the true destination host.');
  }
  if (features.hasPunycode === 1) {
    indicators.push('Uses Punycode encoding (xn--), which is sometimes used in look-alike domains.');
  }
  if (features.isShortener === 1) {
    indicators.push('Uses a URL shortening service that conceals the final destination.');
  }
  if (features.numSubdomains >= 2) {
    indicators.push(
      `Multiple subdomains detected (${features.numSubdomains}), which can mimic trusted brands.`
    );
  }
  if (features.hasSuspiciousKeywords >= 2) {
    indicators.push(
      `Contains multiple security- or account-related keywords (${features.hasSuspiciousKeywords} matched).`
    );
  } else if (features.hasSuspiciousKeywords === 1) {
    indicators.push('Contains an account- or verification-related keyword in the URL.');
  }
  if (features.hasSuspiciousTld === 1) {
    indicators.push('Uses a top-level domain frequently seen in short-lived or abusive sites.');
  }
  if (features.numHyphens >= 3) {
    indicators.push(`High hyphen count detected (${features.numHyphens}) across the URL.`);
  }
  if (features.urlLength >= 75) {
    indicators.push(`Long URL structure (${features.urlLength} characters), exceeding typical lengths.`);
  }
  if (features.numSpecialChars >= 4) {
    indicators.push(
      `Elevated special character count (${features.numSpecialChars}) in path or query string.`
    );
  }
  if (features.hasDoubleSlashInPath === 1) {
    indicators.push('Contains "//" inside the path, which can indicate an open redirect pattern.');
  }
  if (features.hasNonStandardPort === 1) {
    indicators.push('Specifies a non-standard network port.');
  }
  if (features.digitRatio >= 0.2) {
    indicators.push('High proportion of numeric digits relative to total URL length.');
  }
  if (features.hostnameEntropy >= 3.85) {
    indicators.push('Hostname shows elevated character randomness (high entropy).');
  }

  if (indicators.length === 0) {
    if (isPhishing) {
      indicators.push(
        'Combined URL structure matches patterns seen more often in phishing samples than legitimate ones.'
      );
    } else {
      indicators.push('Uses standard HTTPS with a concise, low-complexity domain structure.');
      indicators.push('No raw IP address, Punycode encoding, or URL shortener detected.');
      indicators.push('No suspicious account-harvesting keywords detected.');
    }
  } else if (!isPhishing && features.usesHttps === 1) {
    indicators.unshift('Uses HTTPS encryption with no high-severity structural anomalies.');
  }

  return indicators;
}

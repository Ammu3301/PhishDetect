import dns from 'node:dns/promises';
import net from 'node:net';
import tls from 'node:tls';
import type { ThreatIntel } from '../shared/types.ts';

const CHECK_TIMEOUT_MS = 2200;

function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // multicast / reserved
    return false;
  }

  if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();
    if (normalized === '::1' || normalized === '::') return true;
    if (normalized.startsWith('fe80:') || normalized.startsWith('fc') || normalized.startsWith('fd')) {
      return true;
    }
    if (normalized.startsWith('::ffff:')) {
      return isPrivateOrReservedIp(normalized.slice(7));
    }
    return false;
  }

  return true;
}

function isLocalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower.endsWith('.localhost') ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }
  if (net.isIP(lower)) {
    return isPrivateOrReservedIp(lower);
  }
  return false;
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('timeout')), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function checkTlsMetadata(host: string, connectIp: string, port: number): Promise<ThreatIntel['tls']> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: ThreatIntel['tls']) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    // Connects strictly to the pre-validated public IP with SNI set to the hostname;
    // performs only a TLS handshake to read certificate metadata — never sends HTTP data.
    const socket = tls.connect({
      host: connectIp,
      port,
      servername: host,
      rejectUnauthorized: false,
      timeout: CHECK_TIMEOUT_MS,
    });

    const timer = setTimeout(() => {
      socket.destroy();
      finish({ status: 'unavailable', issuer: null, validFrom: null, validTo: null, daysRemaining: null, authorized: null });
    }, CHECK_TIMEOUT_MS);

    socket.on('secureConnect', () => {
      clearTimeout(timer);
      try {
        const cert = socket.getPeerCertificate();
        const authorized = socket.authorized;
        if (!cert || Object.keys(cert).length === 0) {
          finish({ status: 'unavailable', issuer: null, validFrom: null, validTo: null, daysRemaining: null, authorized });
        } else {
          const validFrom = cert.valid_from ? new Date(cert.valid_from).toISOString() : null;
          const validTo = cert.valid_to ? new Date(cert.valid_to).toISOString() : null;
          const daysRemaining = validTo
            ? Math.round((new Date(validTo).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
            : null;
          const issuer =
            cert.issuer?.O || cert.issuer?.CN || (typeof cert.issuer === 'string' ? cert.issuer : null);

          let status: ThreatIntel['tls']['status'] = 'valid';
          if (daysRemaining !== null && daysRemaining < 0) {
            status = 'expired';
          } else if (!authorized) {
            status = 'untrusted';
          }

          finish({
            status,
            issuer: issuer ? String(issuer).slice(0, 120) : null,
            validFrom,
            validTo,
            daysRemaining,
            authorized,
          });
        }
      } catch {
        finish({ status: 'unavailable', issuer: null, validFrom: null, validTo: null, daysRemaining: null, authorized: null });
      } finally {
        socket.end();
        socket.destroy();
      }
    });

    socket.on('error', () => {
      clearTimeout(timer);
      socket.destroy();
      finish({ status: 'unavailable', issuer: null, validFrom: null, validTo: null, daysRemaining: null, authorized: null });
    });

    socket.on('timeout', () => {
      clearTimeout(timer);
      socket.destroy();
      finish({ status: 'unavailable', issuer: null, validFrom: null, validTo: null, daysRemaining: null, authorized: null });
    });
  });
}

export async function runPassiveThreatIntel(
  parsedUrl: URL,
  enabled: boolean
): Promise<ThreatIntel> {
  const checkedAt = new Date().toISOString();
  if (!enabled || process.env.ENABLE_THREAT_INTEL === 'false') {
    return {
      checkedAt,
      dnsStatus: 'skipped',
      resolvedIps: [],
      tls: { status: 'skipped', issuer: null, validFrom: null, validTo: null, daysRemaining: null, authorized: null },
      notes: ['Passive DNS/TLS lookup was skipped for this scan.'],
    };
  }

  const hostname = parsedUrl.hostname.toLowerCase();
  const isHttps = parsedUrl.protocol === 'https:';
  const notes: string[] = [];

  if (isLocalHostname(hostname)) {
    return {
      checkedAt,
      dnsStatus: 'blocked_private',
      resolvedIps: [],
      tls: { status: 'skipped', issuer: null, validFrom: null, validTo: null, daysRemaining: null, authorized: null },
      notes: ['Private, loopback, or local addresses are blocked from passive network inspection.'],
    };
  }

  let resolvedIps: string[] = [];
  let dnsStatus: ThreatIntel['dnsStatus'] = 'unresolved';

  try {
    const records = await withTimeout(dns.lookup(hostname, { all: true }), CHECK_TIMEOUT_MS);
    resolvedIps = records.map((r) => r.address).slice(0, 4);

    if (resolvedIps.length === 0) {
      dnsStatus = 'unresolved';
      notes.push('No DNS address records were found for this domain.');
    } else if (resolvedIps.some((ip) => isPrivateOrReservedIp(ip))) {
      return {
        checkedAt,
        dnsStatus: 'blocked_private',
        resolvedIps: [],
        tls: { status: 'skipped', issuer: null, validFrom: null, validTo: null, daysRemaining: null, authorized: null },
        notes: ['Domain resolved to a private/reserved IP address; TLS check was blocked for safety.'],
      };
    } else {
      dnsStatus = 'resolved';
      notes.push(`Domain resolved via DNS (${resolvedIps.length} address${resolvedIps.length === 1 ? '' : 'es'}).`);
    }
  } catch {
    dnsStatus = 'unavailable';
    notes.push('DNS resolution could not be completed within timeout or network is restricted.');
  }

  let tlsInfo: ThreatIntel['tls'] = {
    status: isHttps ? 'unavailable' : 'not_https',
    issuer: null,
    validFrom: null,
    validTo: null,
    daysRemaining: null,
    authorized: null,
  };

  if (!isHttps) {
    notes.push('URL uses plain HTTP, so no TLS certificate check applies.');
  } else if (dnsStatus === 'resolved' && resolvedIps[0]) {
    const port = parsedUrl.port ? Number(parsedUrl.port) : 443;
    if (Number.isInteger(port) && port > 0 && port <= 65535) {
      tlsInfo = await checkTlsMetadata(hostname, resolvedIps[0], port);
      if (tlsInfo.status === 'valid') {
        notes.push(
          `TLS certificate is trusted${tlsInfo.issuer ? ` (${tlsInfo.issuer})` : ''}${tlsInfo.daysRemaining !== null ? `, ${tlsInfo.daysRemaining} days left` : ''}.`
        );
      } else if (tlsInfo.status === 'expired') {
        notes.push('TLS certificate appears to be expired.');
      } else if (tlsInfo.status === 'untrusted') {
        notes.push('TLS certificate could not be verified as trusted (self-signed or chain issue).');
      } else {
        notes.push('TLS certificate metadata was unavailable.');
      }
    }
  }

  return {
    checkedAt,
    dnsStatus,
    resolvedIps,
    tls: tlsInfo,
    notes,
  };
}

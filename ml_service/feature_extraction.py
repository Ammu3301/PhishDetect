"""
PhishDetect - URL Feature Extraction Module (Python)
Mirrors shared/urlFeatures.ts 1:1 so training and inference stay identical.
Does NOT visit, open, or send requests to submitted URLs.
"""

import math
import re
from urllib.parse import urlparse

FEATURE_ORDER = [
    "urlLength",
    "domainLength",
    "pathLength",
    "queryLength",
    "numDots",
    "numSubdomains",
    "numHyphens",
    "numSpecialChars",
    "numDigits",
    "numSlashes",
    "usesHttps",
    "hasIpAddress",
    "isShortener",
    "hasSuspiciousKeywords",
    "hasAtSymbol",
    "hasDoubleSlashInPath",
    "hasPunycode",
    "digitRatio",
    "hostnameEntropy",
    "hasNonStandardPort",
    "hasSuspiciousTld",
]

SHORTENER_DOMAINS = {
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd",
    "buff.ly", "adf.ly", "rb.gy", "shorturl.at", "cutt.ly",
    "tiny.cc", "rebrand.ly", "bl.ink",
}

SUSPICIOUS_KEYWORDS = [
    "login", "signin", "sign-in", "verify", "verification", "update",
    "secure", "account", "banking", "bank", "paypal", "password",
    "credential", "confirm", "suspended", "unlock", "wallet", "crypto",
    "recover", "reset", "auth", "webscr", "invoice", "billing",
    "claim", "prize", "gift", "urgent", "expire", "bonus",
    "support", "alert", "office365", "icloud",
]

SUSPICIOUS_TLDS = {
    "xyz", "top", "tk", "ml", "ga", "cf", "gq", "buzz", "click",
    "link", "work", "zip", "mov", "rest", "country", "stream",
    "kim", "men", "support", "info",
}

MULTIPART_TLDS = {
    "co.uk", "org.uk", "ac.uk", "gov.uk", "com.au", "net.au",
    "co.in", "org.in", "gov.in", "ac.in", "co.jp", "com.br",
}

IPV4_RE = re.compile(
    r"^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$"
)


def shannon_entropy(value: str) -> float:
    if not value:
        return 0.0
    freq = {}
    for ch in value:
        freq[ch] = freq.get(ch, 0) + 1
    length = len(value)
    entropy = 0.0
    for count in freq.values():
        p = count / length
        entropy -= p * math.log2(p)
    return round(entropy, 4)


def is_ip_address(host: str) -> bool:
    if not host:
        return False
    clean = host.strip("[]")
    if IPV4_RE.match(clean):
        return True
    if ":" in clean and re.match(r"^[0-9a-fA-F:]+$", clean):
        return True
    return False


def count_subdomains(host: str) -> int:
    if not host or is_ip_address(host):
        return 0
    parts = [p for p in host.lower().split(".") if p]
    if len(parts) <= 2:
        return 0
    last_two = f"{parts[-2]}.{parts[-1]}"
    base_parts = 3 if last_two in MULTIPART_TLDS else 2
    return max(0, len(parts) - base_parts)


def normalize_url(raw_url: str) -> str:
    trimmed = raw_url.strip()
    if not re.match(r"^https?://", trimmed, re.IGNORECASE):
        return f"http://{trimmed}"
    return trimmed


def extract_features(raw_url: str) -> dict:
    normalized = normalize_url(raw_url)
    parsed = urlparse(normalized)

    hostname = (parsed.hostname or "").lower()
    pathname = parsed.path or ""
    query = f"?{parsed.query}" if parsed.query else ""
    path_and_query = f"{pathname}{query}".lower()

    url_length = len(normalized)
    domain_length = len(hostname)
    path_length = len(pathname)
    query_length = len(query)
    num_dots = normalized.count(".")
    num_subdomains = count_subdomains(hostname)
    num_hyphens = normalized.count("-")
    num_special_chars = len(re.findall(r"[@?=&#%!~$+,;:*]", normalized))
    num_digits = len(re.findall(r"\d", normalized))
    num_slashes = normalized.count("/")
    uses_https = 1 if parsed.scheme.lower() == "https" else 0
    has_ip = 1 if is_ip_address(hostname) else 0

    bare_host = hostname[4:] if hostname.startswith("www.") else hostname
    is_shortener = 1 if bare_host in SHORTENER_DOMAINS else 0

    haystack = f"{hostname}{path_and_query}"
    keyword_count = sum(1 for kw in SUSPICIOUS_KEYWORDS if kw in haystack)

    has_at_symbol = 1 if "@" in normalized else 0
    after_protocol = normalized.split("://", 1)[1] if "://" in normalized else normalized
    slash_idx = after_protocol.find("/")
    has_double_slash_in_path = (
        1 if (slash_idx != -1 and "//" in after_protocol[slash_idx:]) else 0
    )
    has_punycode = 1 if "xn--" in hostname else 0
    digit_ratio = round(num_digits / url_length, 4) if url_length > 0 else 0.0
    hostname_entropy = shannon_entropy(bare_host)
    port = parsed.port
    has_non_standard_port = 1 if (port is not None and port not in (80, 443)) else 0
    tld = hostname.split(".")[-1] if (not has_ip and "." in hostname) else ""
    has_suspicious_tld = 1 if tld in SUSPICIOUS_TLDS else 0

    return {
        "urlLength": url_length,
        "domainLength": domain_length,
        "pathLength": path_length,
        "queryLength": query_length,
        "numDots": num_dots,
        "numSubdomains": num_subdomains,
        "numHyphens": num_hyphens,
        "numSpecialChars": num_special_chars,
        "numDigits": num_digits,
        "numSlashes": num_slashes,
        "usesHttps": uses_https,
        "hasIpAddress": has_ip,
        "isShortener": is_shortener,
        "hasSuspiciousKeywords": keyword_count,
        "hasAtSymbol": has_at_symbol,
        "hasDoubleSlashInPath": has_double_slash_in_path,
        "hasPunycode": has_punycode,
        "digitRatio": digit_ratio,
        "hostnameEntropy": hostname_entropy,
        "hasNonStandardPort": has_non_standard_port,
        "hasSuspiciousTld": has_suspicious_tld,
    }


def features_to_vector(features: dict) -> list:
    return [features[key] for key in FEATURE_ORDER]

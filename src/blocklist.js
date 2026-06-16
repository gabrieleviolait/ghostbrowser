const TRACKER_DOMAINS = [
  "doubleclick.net",
  "googlesyndication.com",
  "googleadservices.com",
  "google-analytics.com",
  "googletagmanager.com",
  "analytics.google.com",
  "adservice.google.com",

  "facebook.net",
  "facebook.com/tr",
  "connect.facebook.net",

  "ads-twitter.com",
  "analytics.twitter.com",
  "static.ads-twitter.com",

  "linkedin.com/px",
  "ads.linkedin.com",

  "scorecardresearch.com",
  "quantserve.com",
  "outbrain.com",
  "taboola.com",
  "criteo.com",
  "criteo.net",

  "hotjar.com",
  "hotjar.io",
  "mouseflow.com",
  "fullstory.com",
  "clarity.ms",

  "segment.io",
  "segment.com",
  "mixpanel.com",
  "amplitude.com",

  "adnxs.com",
  "rubiconproject.com",
  "pubmatic.com",
  "openx.net",
  "yieldmo.com",
  "casalemedia.com"
];

function normalizeHost(hostname) {
  return hostname.toLowerCase().replace(/^www\./, "");
}

function hostMatchesBlockedDomain(host, blocked) {
  const normalizedHost = normalizeHost(host);

  if (blocked.includes("/")) {
    return false;
  }

  return normalizedHost === blocked || normalizedHost.endsWith(`.${blocked}`);
}

function urlPathMatchesBlockedRule(url, blocked) {
  if (!blocked.includes("/")) {
    return false;
  }

  return url.includes(blocked);
}

function isBlockedUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    const host = normalizeHost(parsed.hostname);
    const full = `${host}${parsed.pathname}`;

    return TRACKER_DOMAINS.some((blocked) => {
      return hostMatchesBlockedDomain(host, blocked) || urlPathMatchesBlockedRule(full, blocked);
    });
  } catch {
    return false;
  }
}

module.exports = {
  isBlockedUrl,
  TRACKER_DOMAINS
};
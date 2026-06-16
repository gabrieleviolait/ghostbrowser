const SEARCH_URL = "https://duckduckgo.com/?q=";

function hasScheme(input) {
  return /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(input);
}

function looksLikeHost(input) {
  const value = input.trim();

  if (/\s/.test(value)) return false;
  if (value.startsWith("localhost")) return true;
  if (/^\d{1,3}(\.\d{1,3}){3}(:\d+)?(\/.*)?$/.test(value)) return true;
  if (value.includes(".")) return true;

  return false;
}

function normalizeInputToUrl(input) {
  const raw = String(input || "").trim();

  if (!raw) {
    return "https://duckduckgo.com/";
  }

  if (hasScheme(raw)) {
    const parsed = new URL(raw);

    if (!["http:", "https:"].includes(parsed.protocol)) {
      throw new Error("Schema non consentito.");
    }

    return parsed.toString();
  }

  if (looksLikeHost(raw)) {
    const prefix = raw.startsWith("localhost") || /^\d{1,3}(\.\d{1,3}){3}/.test(raw)
      ? "http://"
      : "https://";

    return new URL(`${prefix}${raw}`).toString();
  }

  return `${SEARCH_URL}${encodeURIComponent(raw)}`;
}

function isAllowedWebUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

module.exports = {
  normalizeInputToUrl,
  isAllowedWebUrl
};
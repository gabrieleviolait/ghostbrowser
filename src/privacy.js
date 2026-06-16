const { isBlockedUrl } = require("./blocklist");

function setupPrivacySession(session, options = {}) {
  const onBlocked = typeof options.onBlocked === "function" ? options.onBlocked : () => {};

  session.setPermissionRequestHandler((_webContents, _permission, callback) => {
    callback(false);
  });

  try {
    session.setPermissionCheckHandler(() => false);
  } catch {
    // Alcune versioni Electron possono comportarsi diversamente.
  }

  session.webRequest.onBeforeRequest({ urls: ["<all_urls>"] }, (details, callback) => {
    const shouldBlock =
      details.resourceType === "ping" ||
      details.resourceType === "cspReport" ||
      isBlockedUrl(details.url);

    if (shouldBlock) {
      onBlocked(details);
      callback({ cancel: true });
      return;
    }

    callback({ cancel: false });
  });

  session.webRequest.onBeforeSendHeaders({ urls: ["<all_urls>"] }, (details, callback) => {
    const headers = details.requestHeaders || {};

    headers["DNT"] = "1";
    headers["Sec-GPC"] = "1";

    delete headers["X-Client-Data"];

    callback({
      requestHeaders: headers
    });
  });
}

module.exports = {
  setupPrivacySession
};
const path = require("node:path");
const { app, BrowserWindow, WebContentsView, ipcMain, shell } = require("electron");

const { normalizeInputToUrl, isAllowedWebUrl } = require("./url-utils");
const { setupPrivacySession } = require("./privacy");

const TOOLBAR_HEIGHT = 64;
const HOME_URL = "https://duckduckgo.com/";

let mainWindow = null;
let pageView = null;
let blockedCount = 0;
let privacyReady = false;

app.commandLine.appendSwitch("disable-features", "InterestFeedContentSuggestions");
app.commandLine.appendSwitch("disable-site-isolation-trials");

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 860,
    minHeight: 540,
    title: "Ghost Browser",
    backgroundColor: "#0b1020",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      devTools: !app.isPackaged
    }
  });

  mainWindow.loadFile(path.join(__dirname, "renderer", "index.html"));

  pageView = new WebContentsView({
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      plugins: false,
      spellcheck: false,
      devTools: !app.isPackaged,

      /*
        Niente "persist:" = sessione in memoria.
        Cookie/cache spariscono alla chiusura dell'app.
      */
      partition: "ghostbrowser-private-session"
    }
  });

  pageView.setBackgroundColor("#ffffff");
  mainWindow.contentView.addChildView(pageView);

  resizePageView();

  mainWindow.on("resize", resizePageView);
  mainWindow.on("maximize", resizePageView);
  mainWindow.on("unmaximize", resizePageView);

  setupViewSecurity();
  setupEvents();

  mainWindow.webContents.once("did-finish-load", () => {
    navigateTo(HOME_URL);
    sendState();
  });
}

function resizePageView() {
  if (!mainWindow || !pageView) return;

  const [width, height] = mainWindow.getContentSize();

  pageView.setBounds({
    x: 0,
    y: TOOLBAR_HEIGHT,
    width,
    height: Math.max(0, height - TOOLBAR_HEIGHT)
  });
}

function setupViewSecurity() {
  const wc = pageView.webContents;
  const ses = wc.session;

  if (!privacyReady) {
    setupPrivacySession(ses, {
      onBlocked: (details) => {
        if (details.webContentsId === wc.id) {
          blockedCount += 1;
          sendState();
        }
      }
    });

    privacyReady = true;
  }

  wc.setWindowOpenHandler(({ url }) => {
    if (isAllowedWebUrl(url)) {
      navigateTo(url);
    }

    return { action: "deny" };
  });

  wc.on("will-navigate", (event, url) => {
    if (!isAllowedWebUrl(url)) {
      event.preventDefault();

      if (url.startsWith("mailto:") || url.startsWith("tel:")) {
        shell.openExternal(url).catch(() => {});
      }
    }
  });

  wc.on("did-start-navigation", (_event, _url, isInPlace, isMainFrame) => {
    if (isMainFrame && !isInPlace) {
      blockedCount = 0;
      sendState();
    }
  });
}

function setupEvents() {
  const wc = pageView.webContents;

  wc.on("did-start-loading", sendState);
  wc.on("did-stop-loading", sendState);
  wc.on("did-navigate", sendState);
  wc.on("did-navigate-in-page", sendState);
  wc.on("page-title-updated", sendState);

  wc.on("did-fail-load", (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame) return;

    mainWindow.webContents.send("browser:error", {
      code: errorCode,
      description: errorDescription,
      url: validatedURL
    });

    sendState();
  });
}

async function navigateTo(input) {
  if (!pageView) return;

  const url = normalizeInputToUrl(input);

  if (!isAllowedWebUrl(url)) {
    throw new Error("Schema non consentito. Sono permessi solo http e https.");
  }

  await pageView.webContents.loadURL(url);
  sendState();
}

function getState() {
  if (!pageView) {
    return {
      url: "",
      title: "Ghost Browser",
      loading: false,
      canGoBack: false,
      canGoForward: false,
      secure: false,
      blockedCount: 0
    };
  }

  const wc = pageView.webContents;
  const url = wc.getURL();

  return {
    url,
    title: wc.getTitle() || "Ghost Browser",
    loading: wc.isLoading(),
    canGoBack: wc.canGoBack(),
    canGoForward: wc.canGoForward(),
    secure: url.startsWith("https://"),
    blockedCount
  };
}

function sendState() {
  if (!mainWindow || mainWindow.isDestroyed()) return;

  const state = getState();
  mainWindow.setTitle(state.title ? `${state.title} - Ghost Browser` : "Ghost Browser");
  mainWindow.webContents.send("browser:state", state);
}

ipcMain.handle("browser:navigate", async (_event, input) => {
  await navigateTo(input);
  return getState();
});

ipcMain.handle("browser:back", () => {
  if (pageView?.webContents.canGoBack()) pageView.webContents.goBack();
  return getState();
});

ipcMain.handle("browser:forward", () => {
  if (pageView?.webContents.canGoForward()) pageView.webContents.goForward();
  return getState();
});

ipcMain.handle("browser:reload", () => {
  pageView?.webContents.reload();
  return getState();
});

ipcMain.handle("browser:stop", () => {
  pageView?.webContents.stop();
  return getState();
});

ipcMain.handle("browser:home", async () => {
  await navigateTo(HOME_URL);
  return getState();
});

ipcMain.handle("browser:get-state", () => getState());

ipcMain.handle("browser:clear-data", async () => {
  if (!pageView) return getState();

  const ses = pageView.webContents.session;

  await ses.clearCache();
  await ses.clearStorageData({
    storages: [
      "cookies",
      "filesystem",
      "indexdb",
      "localstorage",
      "shadercache",
      "websql",
      "serviceworkers",
      "cachestorage"
    ]
  });

  blockedCount = 0;
  sendState();

  return getState();
});

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("before-quit", async () => {
  try {
    if (pageView) {
      const ses = pageView.webContents.session;
      await ses.clearCache();
      await ses.clearStorageData();
    }
  } catch {
    // Non bloccare la chiusura dell'app.
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
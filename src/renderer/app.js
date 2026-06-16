const addressForm = document.getElementById("addressForm");
const addressInput = document.getElementById("addressInput");

const backBtn = document.getElementById("backBtn");
const forwardBtn = document.getElementById("forwardBtn");
const reloadBtn = document.getElementById("reloadBtn");
const stopBtn = document.getElementById("stopBtn");
const homeBtn = document.getElementById("homeBtn");
const clearBtn = document.getElementById("clearBtn");

const securityIcon = document.getElementById("securityIcon");
const blockedCount = document.getElementById("blockedCount");
const toast = document.getElementById("toast");

let lastState = null;
let toastTimer = null;

function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 4200);
}

function updateState(state) {
  lastState = state;

  document.title = state.title || "Ghost Browser";

  if (document.activeElement !== addressInput) {
    addressInput.value = state.url || "";
  }

  backBtn.disabled = !state.canGoBack;
  forwardBtn.disabled = !state.canGoForward;
  reloadBtn.hidden = state.loading;
  stopBtn.hidden = !state.loading;

  blockedCount.textContent = String(state.blockedCount || 0);

  securityIcon.classList.remove("secure", "insecure");

  if (state.url?.startsWith("https://")) {
    securityIcon.textContent = "●";
    securityIcon.classList.add("secure");
    securityIcon.title = "Connessione HTTPS";
  } else if (state.url?.startsWith("http://")) {
    securityIcon.textContent = "!";
    securityIcon.classList.add("insecure");
    securityIcon.title = "Connessione non cifrata";
  } else {
    securityIcon.textContent = "○";
    securityIcon.title = "Nessuna pagina caricata";
  }
}

async function safeAction(action) {
  try {
    const state = await action();
    if (state) updateState(state);
  } catch (error) {
    showToast(error?.message || "Operazione non riuscita.");
  }
}

addressForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const value = addressInput.value.trim();
  if (!value) return;

  safeAction(() => window.ghostBrowser.navigate(value));
});

backBtn.addEventListener("click", () => {
  safeAction(() => window.ghostBrowser.back());
});

forwardBtn.addEventListener("click", () => {
  safeAction(() => window.ghostBrowser.forward());
});

reloadBtn.addEventListener("click", () => {
  safeAction(() => window.ghostBrowser.reload());
});

stopBtn.addEventListener("click", () => {
  safeAction(() => window.ghostBrowser.stop());
});

homeBtn.addEventListener("click", () => {
  safeAction(() => window.ghostBrowser.home());
});

clearBtn.addEventListener("click", () => {
  safeAction(async () => {
    const state = await window.ghostBrowser.clearData();
    showToast("Dati sessione cancellati.");
    return state;
  });
});

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();

  if ((event.ctrlKey || event.metaKey) && key === "l") {
    event.preventDefault();
    addressInput.focus();
    addressInput.select();
    return;
  }

  if ((event.ctrlKey || event.metaKey) && key === "r") {
    event.preventDefault();
    safeAction(() => window.ghostBrowser.reload());
    return;
  }

  if (event.key === "Escape" && lastState?.loading) {
    event.preventDefault();
    safeAction(() => window.gvBrowser.stop());
    return;
  }

  if (event.altKey && event.key === "ArrowLeft") {
    event.preventDefault();
    safeAction(() => window.ghostBrowser.back());
    return;
  }

  if (event.altKey && event.key === "ArrowRight") {
    event.preventDefault();
    safeAction(() => window.ghostBrowser.forward());
  }
});

window.ghostBrowser.onState(updateState);

window.ghostBrowser.onError((error) => {
  if (!error?.description) return;
  showToast(`Errore caricamento: ${error.description}`);
});

window.ghostBrowser.getState().then(updateState).catch(() => {});
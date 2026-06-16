const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("ghostBrowser", {
  navigate: (input) => ipcRenderer.invoke("browser:navigate", input),
  back: () => ipcRenderer.invoke("browser:back"),
  forward: () => ipcRenderer.invoke("browser:forward"),
  reload: () => ipcRenderer.invoke("browser:reload"),
  stop: () => ipcRenderer.invoke("browser:stop"),
  home: () => ipcRenderer.invoke("browser:home"),
  getState: () => ipcRenderer.invoke("browser:get-state"),
  clearData: () => ipcRenderer.invoke("browser:clear-data"),

  onState: (callback) => {
    const listener = (_event, state) => callback(state);
    ipcRenderer.on("browser:state", listener);

    return () => {
      ipcRenderer.removeListener("browser:state", listener);
    };
  },

  onError: (callback) => {
    const listener = (_event, error) => callback(error);
    ipcRenderer.on("browser:error", listener);

    return () => {
      ipcRenderer.removeListener("browser:error", listener);
    };
  }
});
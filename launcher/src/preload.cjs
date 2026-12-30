const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("lexy", Object.freeze({
  auth: Object.freeze({
    configureClientId: clientId => ipcRenderer.invoke("auth:configure-client-id", clientId),
    beginMicrosoft: () => ipcRenderer.invoke("auth:begin"),
    finishMicrosoft: () => ipcRenderer.invoke("auth:finish"),
    loginOffline: name => ipcRenderer.invoke("auth:offline", name),
    profile: () => ipcRenderer.invoke("auth:profile"),
    skin: () => ipcRenderer.invoke("auth:skin"),
    logout: () => ipcRenderer.invoke("auth:logout")
  }),
  java: Object.freeze({
    detect: () => ipcRenderer.invoke("java:detect")
  }),
  game: Object.freeze({
    versions: () => ipcRenderer.invoke("game:versions"),
    installFabric: version => ipcRenderer.invoke("game:install-fabric", version),
    installVanilla: version => ipcRenderer.invoke("game:install-vanilla", version),
    launch: options => ipcRenderer.invoke("game:launch", options),
    directory: () => ipcRenderer.invoke("launcher:gameDirectory")
  }),
  mods: Object.freeze({
    search: (query, version) => ipcRenderer.invoke("mods:search", query, version),
    list: () => ipcRenderer.invoke("mods:list"),
    install: (projectId, version) => ipcRenderer.invoke("mods:install", projectId, version),
    toggle: (fileName, enabled) => ipcRenderer.invoke("mods:toggle", fileName, enabled)
  }),
  servers: Object.freeze({
    status: host => ipcRenderer.invoke("servers:status", host)
  }),
  openExternal: url => ipcRenderer.invoke("shell:open", url)
}));

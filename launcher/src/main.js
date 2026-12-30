import { app, BrowserWindow, ipcMain, shell, safeStorage } from "electron";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs/promises";
import { AuthService } from "./services/auth.js";
import { JavaRuntime } from "./services/jvm.js";
import { MojangService } from "./services/mojang.js";
import { ModrinthService } from "./services/mods.js";
import { getServerStatus } from "./services/servers.js";
import { autoUpdater } from "electron-updater";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let mainWindow;
let auth;
let java;
let mojang;
let mods;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 820,
    minWidth: 1050,
    minHeight: 700,
    backgroundColor: "#0a0a0a",
    title: "Lexy Client",
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  mainWindow.once("ready-to-show", () => mainWindow.show());
  if (process.env.LEXY_DEV_SERVER === "1") {
    mainWindow.loadURL("http://127.0.0.1:5173");
    mainWindow.webContents.openDevTools({ mode: "detach" });
  } else {
    mainWindow.loadFile(path.join(__dirname, "../renderer-dist/index.html"));
  }
}

function registerIpc() {
  ipcMain.handle("auth:configure-client-id", (_event, clientId) => auth.configureClientId(clientId));
  ipcMain.handle("auth:begin", async () => {
    const result = await auth.beginMicrosoftDeviceFlow();
    await shell.openExternal(result.verificationUri);
    return result;
  });
  ipcMain.handle("auth:finish", () => auth.finishMicrosoftDeviceFlow());
  ipcMain.handle("auth:offline", (_event, name) => auth.loginOffline(name));
  ipcMain.handle("auth:profile", () => auth.getProfile());
  ipcMain.handle("auth:skin", () => auth.getSkinUrl());
  ipcMain.handle("auth:logout", () => auth.logout());

  ipcMain.handle("java:detect", () => java.detect());
  ipcMain.handle("game:versions", () => mojang.getInstalledVersions());
  ipcMain.handle("game:install-fabric", (_event, gameVersion = "1.21.4") =>
    mojang.installFabric(gameVersion));
  ipcMain.handle("game:install-vanilla", (_event, version) =>
    mojang.installVanillaVersion(version));
  ipcMain.handle("game:launch", async (_event, options = {}) => {
    const profile = await auth.getProfile();
    if (!profile) throw new Error("Inicia sesión antes de jugar.");
    const token = await auth.getMinecraftToken();
    return mojang.launch({
      account: profile,
      accessToken: token,
      versionId: options.versionId,
      memoryMb: options.memoryMb
    });
  });

  ipcMain.handle("mods:search", (_event, query, gameVersion = "1.21.4") =>
    mods.search(query, gameVersion));
  ipcMain.handle("mods:list", () => mods.listInstalled());
  ipcMain.handle("mods:install", (_event, projectId, gameVersion = "1.21.4") =>
    mods.install(projectId, gameVersion));
  ipcMain.handle("mods:toggle", (_event, fileName, enabled) =>
    mods.setEnabled(fileName, enabled));

  ipcMain.handle("servers:status", (_event, host) => getServerStatus(host));
  ipcMain.handle("shell:open", async (_event, rawUrl) => {
    const url = new URL(String(rawUrl));
    if (url.protocol !== "https:") throw new Error("Solo se permiten enlaces HTTPS.");
    return shell.openExternal(url.toString());
  });
  ipcMain.handle("launcher:gameDirectory", () => mojang.gameDir);
}

app.whenReady().then(async () => {
  const gameDir = path.join(app.getPath("userData"), "game");
  await fs.mkdir(gameDir, { recursive: true });
  auth = new AuthService({ safeStorage, userDataPath: app.getPath("userData") });
  java = new JavaRuntime();
  mojang = new MojangService({ gameDir, javaRuntime: java });
  mods = new ModrinthService({ gameDir });
  registerIpc();
  createWindow();

  if (app.isPackaged) {
    autoUpdater.logger = console;
    autoUpdater.on("error", error => console.error("[updater]", error));
    autoUpdater.checkForUpdatesAndNotify().catch(error => console.warn("[updater]", error.message));
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

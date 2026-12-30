import * as skinview3d from "skinview3d";

const $ = selector => document.querySelector(selector);
const state = { profile: null, skinViewer: null, versions: [], selectedVersion: "fabric-loader-0.16.10-1.21.4" };
const featured = [
  { slug: "sodium", title: "Sodium", desc: "Renderizado optimizado", initial: "S" },
  { slug: "lithium", title: "Lithium", desc: "Optimización lógica", initial: "L" },
  { slug: "iris", title: "Iris Shaders", desc: "Compatibilidad con shaders", initial: "I" },
  { slug: "modmenu", title: "Mod Menu", desc: "Gestión de mods en juego", initial: "M" }
];

function toast(message) {
  const node = $("#toast");
  node.textContent = message;
  node.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => node.classList.remove("show"), 3200);
}
function modal(title, message, action = "Cerrar", onAction = () => {}) {
  $("#modalTitle").textContent = title;
  $("#modalText").textContent = message;
  $("#modalAction").textContent = action;
  $("#modalAction").onclick = () => { $("#modal").hidden = true; onAction(); };
  $("#modal").hidden = false;
}
function setBusy(button, busy, label) {
  if (!button) return;
  button.disabled = busy;
  if (busy) {
    button.dataset.previous = button.textContent;
    button.textContent = label || "Procesando...";
  } else if (button.dataset.previous) {
    button.textContent = button.dataset.previous;
  }
}

function initSkin() {
  const canvas = $("#skinCanvas");
  state.skinViewer = new skinview3d.SkinViewer({
    canvas,
    width: 440,
    height: 520,
    zoom: 0.78,
    animation: new skinview3d.IdleAnimation()
  });
  state.skinViewer.controls.enableRotate = true;
  state.skinViewer.controls.enableZoom = false;
  state.skinViewer.autoRotate = true;
  state.skinViewer.autoRotateSpeed = 0.45;
  state.skinViewer.background = null;
  loadDefaultSkin();
}
function loadDefaultSkin() {
  if (!state.skinViewer) return;
  state.skinViewer.loadSkin("https://minotar.net/skin/Steve").catch(() => {});
}
async function updateSkin() {
  if (!state.profile) return loadDefaultSkin();
  $("#skinCaption").textContent = state.profile.name.toUpperCase();
  try {
    const url = await window.lexy.auth.skin();
    if (url) await state.skinViewer.loadSkin(url);
    else loadDefaultSkin();
  } catch { loadDefaultSkin(); }
}
function updateAccount(profile) {
  state.profile = profile;
  const name = profile?.name || "Sin sesión";
  $("#sidebarName").textContent = name;
  $("#sidebarState").textContent = profile ? (profile.offline ? "Cuenta offline" : "Microsoft conectada") : "Cuenta no conectada";
  $("#avatarInitial").textContent = name === "Sin sesión" ? "L" : name[0].toUpperCase();
  $("#microsoftButton").textContent = profile ? name : "Iniciar con Microsoft";
  $("#logoutButton").hidden = !profile;
  updateSkin();
}

async function loadProfile() {
  try { updateAccount(await window.lexy.auth.profile()); }
  catch { updateAccount(null); }
}
async function loginMicrosoft() {
  const button = $("#microsoftButton");
  setBusy(button, true, "Conectando...");
  try {
    let flow;
    try {
      flow = await window.lexy.auth.beginMicrosoft();
    } catch (error) {
      if (!error.message.includes("Falta configurar el Microsoft Application")) throw error;
      const clientId = prompt("Pega el Microsoft Application (client) ID de tu registro público de Microsoft Entra:");
      if (!clientId) throw error;
      await window.lexy.auth.configureClientId(clientId.trim());
      flow = await window.lexy.auth.beginMicrosoft();
    }
    modal("Confirma tu cuenta Microsoft", `Abre la página de Microsoft y escribe el código ${flow.userCode}. Deja esta ventana abierta mientras autorizas el acceso.`, "Ya autoricé", async () => {
      try {
        toast("Esperando confirmación de Microsoft...");
        const profile = await window.lexy.auth.finishMicrosoft();
        updateAccount(profile);
        toast(`Sesión iniciada como ${profile.name}.`);
      } catch (error) { modal("No se pudo iniciar sesión", error.message); }
      finally { setBusy(button, false); }
    });
    $("#modalText").textContent += `\n\nCódigo: ${flow.userCode}`;
    setBusy(button, false);
  } catch (error) {
    setBusy(button, false);
    modal("Error de inicio de sesión", error.message);
  }
}
async function loginOffline() {
  const name = prompt("Nombre de usuario offline (3-16 caracteres):");
  if (!name) return;
  try {
    const profile = await window.lexy.auth.loginOffline(name);
    updateAccount(profile);
    toast(`Cuenta offline creada: ${profile.name}`);
  } catch (error) { modal("Nombre no válido", error.message); }
}
async function installFabric() {
  const button = $("#addVersionButton");
  setBusy(button, true, "Instalando Fabric...");
  try {
    const result = await window.lexy.game.installFabric("1.21.4");
    toast(`Instalación lista: ${result.id}`);
    state.selectedVersion = result.id;
    await loadVersions();
  } catch (error) { modal("No se pudo instalar Fabric", error.message); }
  finally { setBusy(button, false); }
}
async function loadVersions() {
  try {
    state.versions = await window.lexy.game.versions();
    $("#versionCount").textContent = state.versions.length;
    const list = $("#versionList");
    list.replaceChildren();
    if (!state.versions.length) {
      list.innerHTML = '<div class="empty-state">No hay instalaciones. Usa “Agregar versión” para instalar Fabric.</div>';
    }
    for (const item of state.versions) {
      const row = document.createElement("div");
      row.className = "version-row";
      const title = document.createElement("div");
      title.className = "version-row-title";
      title.innerHTML = `<span class="version-mark">L</span><div><strong></strong><small></small></div>`;
      title.querySelector("strong").textContent = item.id;
      title.querySelector("small").textContent = item.type === "fabric" || item.id.includes("fabric") ? "Fabric Loader" : "Minecraft";
      const button = document.createElement("button");
      button.className = "use-version";
      button.textContent = state.selectedVersion === item.id ? "Seleccionada" : "Usar";
      button.onclick = () => {
        state.selectedVersion = item.id;
        $("#profileSelect").value = item.id;
        loadVersions();
      };
      row.append(title, button);
      list.append(row);
    }
    const select = $("#profileSelect");
    select.replaceChildren();
    for (const item of state.versions) {
      const option = document.createElement("option");
      option.value = item.id;
      option.textContent = item.id;
      select.append(option);
    }
    if (!state.versions.some(v => v.id === state.selectedVersion)) {
      state.selectedVersion = state.versions.find(v => v.id.includes("fabric"))?.id || state.versions[0]?.id || "";
    }
    select.value = state.selectedVersion;
  } catch (error) { toast(error.message); }
}
async function launchGame() {
  if (!state.profile) {
    modal("Inicia sesión", "Para jugar necesitas iniciar sesión con Microsoft o elegir una cuenta offline.", "Cuenta offline", loginOffline);
    return;
  }
  const button = $("#playButton");
  setBusy(button, true, "Preparando Minecraft...");
  try {
    const result = await window.lexy.game.launch({ versionId: $("#profileSelect").value || state.selectedVersion });
    toast(`Minecraft iniciado · PID ${result.pid}`);
  } catch (error) { modal("No se pudo iniciar Minecraft", error.message); }
  finally { setBusy(button, false); }
}
async function loadInstalledMods() {
  try {
    const mods = await window.lexy.mods.list();
    const list = $("#installedMods");
    list.replaceChildren();
    if (!mods.length) {
      list.innerHTML = '<div class="empty-state small-empty">Todavía no hay mods instalados.</div>';
      return;
    }
    for (const mod of mods) {
      const row = document.createElement("div");
      row.className = "installed-mod";
      const name = document.createElement("span");
      name.textContent = mod.name;
      const toggle = document.createElement("button");
      toggle.className = `mini-toggle ${mod.enabled ? "on" : ""}`;
      toggle.textContent = mod.enabled ? "Activo" : "Desactivado";
      toggle.onclick = async () => {
        await window.lexy.mods.toggle(mod.fileName, !mod.enabled);
        loadInstalledMods();
      };
      row.append(name, toggle);
      list.append(row);
    }
  } catch (error) { toast(error.message); }
}
async function installMod(slug) {
  const button = document.querySelector(`[data-mod="${slug}"]`);
  setBusy(button, true, "…");
  try {
    const result = await window.lexy.mods.install(slug, "1.21.4");
    toast(`Instalado: ${result.fileName}`);
    await loadInstalledMods();
  } catch (error) { modal("No se pudo instalar el mod", error.message); }
  finally { setBusy(button, false); }
}
async function loadServer(host, prefix) {
  try {
    const data = await window.lexy.servers.status(host);
    const count = data.online ? `${data.players.toLocaleString("es-MX")} / ${data.maxPlayers.toLocaleString("es-MX")}` : "Offline";
    const small = document.getElementById(prefix + "Count");
    const large = document.getElementById(prefix + "CountLarge");
    const status = document.getElementById(prefix + "Status");
    if (small) small.textContent = count;
    if (large) large.textContent = count;
    if (status) {
      status.textContent = data.online ? "En línea" : "Desconectado";
      status.classList.toggle("online", data.online);
    }
  } catch {}
}
function showPage(page) {
  document.querySelectorAll(".page").forEach(node => node.classList.toggle("active", node.id === page + "Page"));
  document.querySelectorAll(".nav-item").forEach(node => node.classList.toggle("active", node.dataset.page === page));
  $("#pageLabel").textContent = page.toUpperCase();
  if (page === "versions") { loadVersions(); loadInstalledMods(); }
  if (page === "servers") {
    loadServer("mc.hypixel.net", "hypixel");
    loadServer("minemen.club", "minemen");
  }
}

document.querySelectorAll("[data-page]").forEach(button => button.addEventListener("click", () => showPage(button.dataset.page)));
$("#microsoftButton").addEventListener("click", () => state.profile ? toast("Ya hay una sesión iniciada.") : loginMicrosoft());
$("#playButton").addEventListener("click", launchGame);
$("#addVersionButton").addEventListener("click", installFabric);
$("#profileSelect").addEventListener("change", event => { state.selectedVersion = event.target.value; });
$("#logoutButton").addEventListener("click", async () => { await window.lexy.auth.logout(); updateAccount(null); });
$("#discordButton").addEventListener("click", () => window.lexy.openExternal("https://discord.com"));
$("#discordCardButton").addEventListener("click", () => window.lexy.openExternal("https://discord.com"));
$("#modalClose").addEventListener("click", () => { $("#modal").hidden = true; });
document.querySelectorAll(".install-mod").forEach(button => button.addEventListener("click", () => installMod(button.dataset.mod)));
document.querySelectorAll(".copy-server").forEach(button => button.addEventListener("click", async () => {
  await navigator.clipboard.writeText(button.dataset.copy);
  toast("IP copiada.");
}));

initSkin();
loadProfile();
loadVersions();
loadInstalledMods();
loadServer("mc.hypixel.net", "hypixel");
loadServer("minemen.club", "minemen");
window.lexy.java.detect().then(info => {
  $("#javaStatus").innerHTML = info ? `<i></i> Java ${info.version}` : '<i class="warning"></i> Java 21 requerido';
  if (!info) toast("No se detectó Java 21. Instala Temurin 21 para iniciar Minecraft.");
}).catch(() => {});

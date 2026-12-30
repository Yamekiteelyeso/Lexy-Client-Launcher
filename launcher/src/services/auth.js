import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

const DEVICE_ENDPOINT = "https://login.microsoftonline.com/consumers/oauth2/v2.0/devicecode";
const TOKEN_ENDPOINT = "https://login.microsoftonline.com/consumers/oauth2/v2.0/token";
const XBL_ENDPOINT = "https://user.auth.xboxlive.com/user/authenticate";
const XSTS_ENDPOINT = "https://xsts.auth.xboxlive.com/xsts/authorize";
const MC_LOGIN_ENDPOINT = "https://api.minecraftservices.com/authentication/login_with_xbox";
const MC_PROFILE_ENDPOINT = "https://api.minecraftservices.com/minecraft/profile";

async function readJson(response) {
  const body = await response.text();
  let parsed = {};
  try { parsed = body ? JSON.parse(body) : {}; } catch {}
  if (!response.ok) {
    const detail = parsed.error_description || parsed.errorMessage || parsed.message || body;
    throw new Error(`HTTP ${response.status}: ${detail || response.statusText}`);
  }
  return parsed;
}

function offlineUuid(username) {
  const bytes = crypto.createHash("md5").update(Buffer.from(`OfflinePlayer:${username}`, "utf8")).digest();
  bytes[6] = (bytes[6] & 0x0f) | 0x30;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join("-");
}

export class AuthService {
  constructor({ safeStorage, userDataPath }) {
    this.safeStorage = safeStorage;
    this.storagePath = path.join(userDataPath, "account.enc");
    this.clientId = process.env.MICROSOFT_CLIENT_ID || "";
    this.pendingDevice = null;
    this.session = null;
  }

  async #persist() {
    if (!this.session) {
      await fs.rm(this.storagePath, { force: true });
      return;
    }
    const payload = Buffer.from(JSON.stringify(this.session), "utf8");
    const encrypted = this.safeStorage.isEncryptionAvailable()
      ? this.safeStorage.encryptString(payload.toString("utf8"))
      : payload;
    await fs.writeFile(this.storagePath, encrypted, { mode: 0o600 });
  }

  async #load() {
    if (this.session) return this.session;
    try {
      const bytes = await fs.readFile(this.storagePath);
      const plain = this.safeStorage.isEncryptionAvailable()
        ? this.safeStorage.decryptString(bytes)
        : bytes.toString("utf8");
      this.session = JSON.parse(plain);
      return this.session;
    } catch {
      return null;
    }
  }

  async beginMicrosoftDeviceFlow() {
    if (!this.clientId) throw new Error("Falta MICROSOFT_CLIENT_ID. Configúralo en launcher/.env y reinicia.");
    const response = await fetch(DEVICE_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: this.clientId,
        scope: "XboxLive.signin offline_access"
      })
    });
    const data = await readJson(response);
    this.pendingDevice = { ...data, startedAt: Date.now() };
    return {
      userCode: data.user_code,
      verificationUri: data.verification_uri_complete || data.verification_uri,
      message: data.message,
      expiresIn: data.expires_in,
      interval: data.interval || 5
    };
  }

  async finishMicrosoftDeviceFlow() {
    const device = this.pendingDevice;
    if (!device) throw new Error("Primero solicita un código de inicio de sesión.");
    const expiresAt = device.startedAt + Number(device.expires_in) * 1000;
    let interval = Math.max(3, Number(device.interval) || 5) * 1000;
    while (Date.now() < expiresAt) {
      await new Promise(resolve => setTimeout(resolve, interval));
      const response = await fetch(TOKEN_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "urn:ietf:params:oauth:grant-type:device_code",
          client_id: this.clientId,
          device_code: device.device_code
        })
      });
      const token = await response.json().catch(() => ({}));
      if (response.ok) {
        this.pendingDevice = null;
        return this.#completeXboxLogin(token);
      }
      if (token.error === "authorization_pending") continue;
      if (token.error === "slow_down") { interval += 5000; continue; }
      if (token.error === "authorization_declined") throw new Error("El inicio de sesión fue rechazado.");
      if (token.error === "expired_token") break;
      throw new Error(token.error_description || token.error || "No se pudo completar OAuth.");
    }
    this.pendingDevice = null;
    throw new Error("El código de dispositivo expiró. Solicita uno nuevo.");
  }

  async #completeXboxLogin(oauth) {
    const xbl = await readJson(await fetch(XBL_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({
        Properties: {
          AuthMethod: "RPS",
          SiteName: "user.auth.xboxlive.com",
          RpsTicket: `d=${oauth.access_token}`
        },
        RelyingParty: "http://auth.xboxlive.com",
        TokenType: "JWT"
      })
    }));
    const xsts = await readJson(await fetch(XSTS_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({
        Properties: { SandboxId: "RETAIL", UserTokens: [xbl.Token] },
        RelyingParty: "rp://api.minecraftservices.com/",
        TokenType: "JWT"
      })
    }));
    const uhs = xsts?.DisplayClaims?.xui?.[0]?.uhs;
    if (!uhs || !xsts.Token) throw new Error("Xbox XSTS no devolvió un usuario válido.");
    const minecraft = await readJson(await fetch(MC_LOGIN_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identityToken: `XBL3.0 x=${uhs};${xsts.Token}` })
    }));
    const profile = await readJson(await fetch(MC_PROFILE_ENDPOINT, {
      headers: { Authorization: `Bearer ${minecraft.access_token}` }
    }));
    this.session = {
      accessToken: minecraft.access_token,
      refreshToken: oauth.refresh_token,
      expiresAt: Date.now() + Number(minecraft.expires_in || 86400) * 1000,
      profile: {
        name: profile.name,
        uuid: profile.id.replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, "$1-$2-$3-$4-$5"),
        id: profile.id,
        offline: false
      }
    };
    await this.#persist();
    return this.session.profile;
  }

  async loginOffline(rawName) {
    const name = String(rawName || "").trim();
    if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) {
      throw new Error("El nombre offline debe tener entre 3 y 16 caracteres: letras, números o guion bajo.");
    }
    this.session = {
      accessToken: null,
      refreshToken: null,
      expiresAt: null,
      profile: { name, uuid: offlineUuid(name), offline: true }
    };
    await this.#persist();
    return this.session.profile;
  }

  async getProfile() {
    const session = await this.#load();
    return session?.profile || null;
  }

  async getMinecraftToken() {
    const session = await this.#load();
    if (!session) throw new Error("No hay una sesión iniciada.");
    if (session.profile.offline) return "0";
    if (session.expiresAt && session.expiresAt > Date.now() + 60_000) return session.accessToken;
    if (!session.refreshToken) throw new Error("La sesión expiró. Vuelve a iniciar sesión.");
    const response = await fetch(TOKEN_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: this.clientId,
        grant_type: "refresh_token",
        refresh_token: session.refreshToken,
        scope: "XboxLive.signin offline_access"
      })
    });
    const refreshed = await readJson(response);
    const profile = session.profile;
    this.session = {
      ...session,
      accessToken: refreshed.access_token,
      refreshToken: refreshed.refresh_token || session.refreshToken,
      expiresAt: Date.now() + Number(refreshed.expires_in || 3600) * 1000,
      profile
    };
    await this.#persist();
    return this.session.accessToken;
  }

  async getSkinUrl() {
    const session = await this.#load();
    if (!session?.profile || session.profile.offline) return null;
    const response = await fetch(`https://sessionserver.mojang.com/session/minecraft/profile/${session.profile.id}`);
    if (!response.ok) return null;
    const data = await response.json();
    const texture = data.properties?.find(item => item.name === "textures");
    if (!texture) return null;
    try {
      const decoded = JSON.parse(Buffer.from(texture.value, "base64").toString("utf8"));
      return decoded.textures?.SKIN?.url || null;
    } catch { return null; }
  }

  async logout() {
    this.session = null;
    this.pendingDevice = null;
    await this.#persist();
    return true;
  }
}

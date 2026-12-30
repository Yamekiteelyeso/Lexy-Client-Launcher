import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import yauzl from "yauzl";

const MANIFEST_URL = "https://piston-meta.mojang.com/mc/game/version_manifest_v2.json";
const PLATFORM = process.platform === "win32" ? "windows" : process.platform === "darwin" ? "osx" : "linux";
const ARCH = process.arch === "arm64" ? " arm64" : " 64";

function hashFile(buffer) {
  return crypto.createHash("sha1").update(buffer).digest("hex");
}
function inside(root, target) {
  const relative = path.relative(root, target);
  return relative && !relative.startsWith("..") && !path.isAbsolute(relative);
}
function ruleAllowed(rules = []) {
  if (!rules.length) return true;
  let allowed = false;
  for (const rule of rules) {
    const osRule = rule.os;
    const matches = !osRule || (!osRule.name || osRule.name === PLATFORM) &&
      (!osRule.arch || osRule.arch === (process.arch === "x64" ? "x86_64" : process.arch));
    if (matches) allowed = rule.action === "allow";
  }
  return allowed;
}
async function fetchJson(url) {
  const response = await fetch(url, { headers: { "User-Agent": "LexyClient/1.0" } });
  if (!response.ok) throw new Error(`No se pudo consultar ${url} (${response.status}).`);
  return response.json();
}
async function writeDownload(url, destination, expectedSha1) {
  await fs.mkdir(path.dirname(destination), { recursive: true });
  try {
    const current = await fs.readFile(destination);
    if (!expectedSha1 || hashFile(current) === expectedSha1) return;
  } catch {}
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Descarga fallida ${response.status}: ${url}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (expectedSha1 && hashFile(buffer) !== expectedSha1) throw new Error(`SHA-1 incorrecto: ${url}`);
  const temp = destination + ".part";
  await fs.writeFile(temp, buffer);
  await fs.rename(temp, destination);
}
async function pool(items, worker, limit = 8) {
  let cursor = 0;
  const count = Math.min(limit, items.length);
  await Promise.all(Array.from({ length: count }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      await worker(items[index], index);
    }
  }));
}
function mavenPath(coordinate) {
  const [group, artifact, version, classifier] = coordinate.split(":");
  return path.join(...group.split("."), artifact, version, `${artifact}-${version}${classifier ? "-" + classifier : ""}.jar`);
}
function interpolate(value, values) {
  return String(value).replace(/\$\{([^}]+)\}/g, (_m, key) => values[key] ?? "");
}
function flattenArguments(items = []) {
  const out = [];
  for (const item of items) {
    if (typeof item === "string") out.push(item);
    else if (item && ruleAllowed(item.rules)) {
      const values = Array.isArray(item.value) ? item.value : [item.value];
      for (const value of values) if (typeof value === "string") out.push(value);
    }
  }
  return out;
}

export class MojangService {
  constructor({ gameDir, javaRuntime }) {
    this.gameDir = gameDir;
    this.javaRuntime = javaRuntime;
    this.manifestCache = null;
  }

  async manifest() {
    if (!this.manifestCache) this.manifestCache = await fetchJson(MANIFEST_URL);
    return this.manifestCache;
  }

  async getInstalledVersions() {
    const root = path.join(this.gameDir, "versions");
    await fs.mkdir(root, { recursive: true });
    const entries = await fs.readdir(root, { withFileTypes: true });
    const versions = [];
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const jsonPath = path.join(root, entry.name, `${entry.name}.json`);
      try {
        const metadata = JSON.parse(await fs.readFile(jsonPath, "utf8"));
        versions.push({ id: entry.name, type: metadata.type || (metadata.inheritsFrom ? "fabric" : "custom") });
      } catch {}
    }
    return versions.sort((a,b) => a.id.localeCompare(b.id));
  }

  async installVanillaVersion(versionId = "1.21.4") {
    const manifest = await this.manifest();
    const entry = manifest.versions.find(v => v.id === versionId);
    if (!entry) throw new Error(`La versión ${versionId} no aparece en el manifiesto de Mojang.`);
    const metadata = await fetchJson(entry.url);
    const versionDir = path.join(this.gameDir, "versions", versionId);
    await fs.mkdir(versionDir, { recursive: true });
    await fs.writeFile(path.join(versionDir, `${versionId}.json`), JSON.stringify(metadata, null, 2));
    if (!metadata.downloads?.client?.url) throw new Error("Mojang no publicó el client.jar para esta versión.");
    await writeDownload(metadata.downloads.client.url,
      path.join(versionDir, `${versionId}.jar`), metadata.downloads.client.sha1);

    const libraries = (metadata.libraries || []).filter(lib => ruleAllowed(lib.rules));
    const nativeDir = path.join(versionDir, "natives");
    await fs.mkdir(nativeDir, { recursive: true });
    await pool(libraries, async lib => {
      const artifact = lib.downloads?.artifact;
      if (artifact?.url && artifact.path) {
        await writeDownload(artifact.url, path.join(this.gameDir, "libraries", artifact.path), artifact.sha1);
      }
      const classifierKey = lib.natives?.[PLATFORM]?.replace("${arch}", process.arch === "x64" ? "64" : "32");
      const native = classifierKey && lib.downloads?.classifiers?.[classifierKey];
      if (native?.url && native.path) {
        const zipPath = path.join(this.gameDir, "libraries", native.path);
        await writeDownload(native.url, zipPath, native.sha1);
        await this.#extractNativeArchive(zipPath, nativeDir, lib.extract?.exclude || []);
      }
    }, 8);

    if (metadata.assetIndex?.url) {
      const index = await fetchJson(metadata.assetIndex.url);
      const indexPath = path.join(this.gameDir, "assets", "indexes", `${metadata.assetIndex.id}.json`);
      await fs.mkdir(path.dirname(indexPath), { recursive: true });
      await fs.writeFile(indexPath, JSON.stringify(index));
      const objects = Object.values(index.objects || {});
      await pool(objects, async item => {
        const destination = path.join(this.gameDir, "assets", "objects", item.hash.slice(0,2), item.hash);
        await writeDownload(`https://resources.download.minecraft.net/${item.hash.slice(0,2)}/${item.hash}`, destination, item.hash);
      }, 12);
    }
    return { id: versionId, assets: Object.keys(metadata.assetIndex ? (await fetchJson(metadata.assetIndex.url)).objects || {} : {}).length };
  }

  async #extractNativeArchive(zipPath, destination, excludes) {
    await new Promise((resolve, reject) => {
      yauzl.open(zipPath, { lazyEntries: true }, (error, zip) => {
        if (error) return reject(error);
        zip.readEntry();
        zip.on("entry", entry => {
          const normalized = entry.fileName.replace(/\\/g, "/");
          if (normalized.endsWith("/") || normalized.startsWith("META-INF/") ||
              excludes.some(prefix => normalized.startsWith(prefix))) {
            zip.readEntry(); return;
          }
          const target = path.resolve(destination, normalized);
          if (!inside(destination, target)) { zip.readEntry(); return; }
          zip.openReadStream(entry, (streamError, stream) => {
            if (streamError) return reject(streamError);
            fs.mkdir(path.dirname(target), { recursive: true })
              .then(() => {
                const chunks = [];
                stream.on("data", chunk => chunks.push(chunk));
                stream.on("error", reject);
                stream.on("end", async () => {
                  try { await fs.writeFile(target, Buffer.concat(chunks)); zip.readEntry(); }
                  catch (writeError) { reject(writeError); }
                });
              }).catch(reject);
          });
        });
        zip.on("end", resolve);
        zip.on("error", reject);
      });
    });
  }

  async installFabric(gameVersion = "1.21.4", loaderVersion = "0.16.10") {
    await this.installVanillaVersion(gameVersion);
    const url = `https://meta.fabricmc.net/v2/versions/loader/${encodeURIComponent(gameVersion)}/${encodeURIComponent(loaderVersion)}/profile/json`;
    const profile = await fetchJson(url);
    if (!profile.id || !profile.inheritsFrom) throw new Error("Meta Fabric devolvió un perfil incompleto.");
    const libraries = (profile.libraries || []).filter(lib => ruleAllowed(lib.rules));
    await pool(libraries, async lib => {
      const artifact = lib.downloads?.artifact;
      if (artifact?.url && artifact.path) {
        await writeDownload(artifact.url, path.join(this.gameDir, "libraries", artifact.path), artifact.sha1);
      }
    }, 8);
    const dir = path.join(this.gameDir, "versions", profile.id);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, `${profile.id}.json`), JSON.stringify(profile, null, 2));
    return { id: profile.id, loaderVersion };
  }

  async #readVersion(id) {
    const file = path.join(this.gameDir, "versions", id, `${id}.json`);
    return JSON.parse(await fs.readFile(file, "utf8"));
  }

  async #resolveMetadata(id, seen = new Set()) {
    if (seen.has(id)) throw new Error("Cadena de herencia de versiones circular.");
    seen.add(id);
    const child = await this.#readVersion(id);
    if (!child.inheritsFrom) return { root: child, chain: [child] };
    const parent = await this.#resolveMetadata(child.inheritsFrom, seen);
    return { root: parent.root, chain: [...parent.chain, child] };
  }

  async launch({ account, accessToken, versionId, memoryMb = 4096 }) {
    const installed = await this.getInstalledVersions();
    const selected = versionId || installed.find(v => v.id.startsWith("fabric-loader-"))?.id;
    if (!selected) throw new Error("No hay una versión Fabric instalada. Instálala desde Versiones.");
    const { root, chain } = await this.#resolveMetadata(selected);
    if (!root.downloads?.client?.url) throw new Error("No se encontró el cliente base de esta instalación.");
    const runtime = await this.javaRuntime.detect();
    if (!runtime) throw new Error("Se requiere Java 21 o superior. Instala Temurin 21 y vuelve a abrir Lexy Client.");
    const versionDir = path.join(this.gameDir, "versions", selected);
    const assetsDir = path.join(this.gameDir, "assets");
    const libraries = chain.flatMap(v => v.libraries || []).filter(lib => ruleAllowed(lib.rules));
    const cp = [];
    for (const lib of libraries) {
      if (lib.downloads?.artifact?.path) cp.push(path.join(this.gameDir, "libraries", lib.downloads.artifact.path));
      else if (!lib.downloads?.classifiers && lib.name) cp.push(path.join(this.gameDir, "libraries", mavenPath(lib.name)));
    }
    cp.push(path.join(this.gameDir, "versions", root.id, `${root.id}.jar`));

    const nativesDir = path.join(this.gameDir, "versions", root.id, "natives");
    const values = {
      auth_player_name: account.name,
      version_name: selected,
      game_directory: this.gameDir,
      assets_root: assetsDir,
      assets_index_name: root.assetIndex?.id || "legacy",
      auth_uuid: account.uuid.replace(/-/g, ""),
      auth_access_token: accessToken || "0",
      clientid: "",
      auth_xuid: "",
      user_type: account.offline ? "legacy" : "msa",
      version_type: "release",
      natives_directory: nativesDir,
      launcher_name: "Lexy Client",
      launcher_version: "1.0.0",
      classpath: cp.join(path.delimiter),
      classpath_separator: path.delimiter,
      library_directory: path.join(this.gameDir, "libraries"),
      resolution_width: "1280",
      resolution_height: "720"
    };
    const gameArgs = chain.flatMap(v => flattenArguments(v.arguments?.game || []));
    const jvmArgs = chain.flatMap(v => flattenArguments(v.arguments?.jvm || []));
    const expand = args => args.map(arg => interpolate(arg, values));
    const args = [
      `-Xms1G`, `-Xmx${Math.max(2048, Number(memoryMb) || 4096)}M`,
      `-Djava.library.path=${nativesDir}`,
      ...expand(jvmArgs),
      "-cp", values.classpath,
      chain.at(-1).mainClass || root.mainClass,
      ...expand(gameArgs)
    ];
    if (!gameArgs.includes("--gameDir")) args.push("--gameDir", this.gameDir);
    if (!gameArgs.includes("--assetsDir")) args.push("--assetsDir", assetsDir);
    if (!gameArgs.includes("--assetIndex")) args.push("--assetIndex", values.assets_index_name);
    const processHandle = spawn(runtime.path, args, {
      cwd: this.gameDir,
      detached: false,
      stdio: "ignore",
      windowsHide: true
    });
    processHandle.on("error", error => console.error("[Lexy launch]", error));
    processHandle.unref();
    return { pid: processHandle.pid, versionId: selected, java: runtime.version };
  }
}

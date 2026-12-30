import fs from "node:fs/promises";
import path from "node:path";

const API = "https://api.modrinth.com/v2";

export class ModrinthService {
  constructor({ gameDir }) {
    this.modsDir = path.join(gameDir, "mods");
  }

  async #request(url) {
    const response = await fetch(url, { headers: { "User-Agent": "LexyClient/1.0 (launcher)" } });
    if (!response.ok) throw new Error(`Modrinth respondió ${response.status}.`);
    return response.json();
  }

  async search(query, gameVersion = "1.21.4") {
    const facets = JSON.stringify([["versions:" + gameVersion], ["categories:fabric"]]);
    const url = new URL(API + "/search");
    url.searchParams.set("query", String(query || ""));
    url.searchParams.set("facets", facets);
    url.searchParams.set("limit", "20");
    const data = await this.#request(url);
    return (data.hits || []).map(hit => ({
      projectId: hit.project_id,
      slug: hit.slug,
      title: hit.title,
      description: hit.description,
      downloads: hit.downloads,
      icon: hit.icon_url,
      source: "Modrinth"
    }));
  }

  async listInstalled() {
    await fs.mkdir(this.modsDir, { recursive: true });
    const entries = await fs.readdir(this.modsDir, { withFileTypes: true });
    return entries.filter(entry => entry.isFile() && /\.jar(?:\.disabled)?$/i.test(entry.name))
      .map(entry => ({
        fileName: entry.name,
        enabled: entry.name.endsWith(".jar"),
        name: entry.name.replace(/\.jar(?:\.disabled)?$/i, "")
      }));
  }

  async install(projectId, gameVersion = "1.21.4") {
    if (!/^[\w-]+$/.test(String(projectId))) throw new Error("Identificador Modrinth no válido.");
    const versions = await this.#request(
      `${API}/project/${encodeURIComponent(projectId)}/version?game_versions=${encodeURIComponent(JSON.stringify([gameVersion]))}&loaders=${encodeURIComponent(JSON.stringify(["fabric"]))}`
    );
    const version = versions.find(item => item.status === "approved") || versions[0];
    if (!version?.files?.length) throw new Error("No se encontró un archivo Fabric compatible para esa versión.");
    const file = version.files.find(item => item.primary) || version.files[0];
    await fs.mkdir(this.modsDir, { recursive: true });
    const safeName = path.basename(file.filename).replace(/[^\w.()+ -]/g, "_");
    const destination = path.join(this.modsDir, safeName);
    const response = await fetch(file.url);
    if (!response.ok) throw new Error("No se pudo descargar el mod.");
    const buffer = Buffer.from(await response.arrayBuffer());
    if (file.hashes?.sha512) {
      const actual = await import("node:crypto").then(({ default: crypto }) =>
        crypto.createHash("sha512").update(buffer).digest("hex"));
      if (actual !== file.hashes.sha512) throw new Error("La verificación SHA-512 del mod falló.");
    }
    await fs.writeFile(destination, buffer);
    return { fileName: safeName, version: version.version_number };
  }

  async setEnabled(fileName, enabled) {
    const safe = path.basename(String(fileName));
    if (safe !== fileName || !/\.jar(?:\.disabled)?$/i.test(safe)) throw new Error("Nombre de archivo no válido.");
    const source = path.join(this.modsDir, safe);
    const target = path.join(this.modsDir, safe.endsWith(".disabled") ? safe.slice(0, -9) : safe + ".disabled");
    if (enabled && safe.endsWith(".disabled")) await fs.rename(source, target);
    else if (!enabled && !safe.endsWith(".disabled")) await fs.rename(source, target);
    return this.listInstalled();
  }
}

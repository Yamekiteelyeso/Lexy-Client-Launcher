export async function getServerStatus(host) {
  const address = String(host || "").trim().toLowerCase();
  if (!/^[a-z0-9.-]{1,253}(?::\d{1,5})?$/.test(address)) throw new Error("Dirección de servidor no válida.");
  const response = await fetch(`https://api.mcsrvstat.us/3/${encodeURIComponent(address)}`);
  if (!response.ok) return { online: false, host: address };
  const data = await response.json();
  return {
    online: Boolean(data.online),
    host: address,
    players: data.players?.online ?? 0,
    maxPlayers: data.players?.max ?? 0,
    motd: (data.motd?.clean || []).join(" ").slice(0, 120),
    version: data.version || ""
  };
}

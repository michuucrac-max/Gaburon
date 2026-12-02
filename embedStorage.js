import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

const FILE = path.resolve("./saved-embeds.json");
function read() {
  try {
    const data = JSON.parse(fs.readFileSync(FILE, "utf8"));
    return data && typeof data === "object" ? data : { guilds: {} };
  } catch { return { guilds: {} }; }
}
function write(data) {
  const temp = FILE + ".tmp";
  try {
    fs.writeFileSync(temp, JSON.stringify(data, null, 2), "utf8");
    fs.renameSync(temp, FILE);
    return true;
  } catch (error) {
    try { if (fs.existsSync(temp)) fs.unlinkSync(temp); } catch {}
    console.error("[GABURON] Error guardando la biblioteca de embeds:", error);
    return false;
  }
}
export function getSavedEmbeds(guildId) {
  const data = read();
  return Array.isArray(data.guilds?.[guildId]) ? data.guilds[guildId] : [];
}
export function getSavedEmbed(guildId, id) {
  return getSavedEmbeds(guildId).find(item => item.id === id) || null;
}
export function saveEmbedTemplate(guildId, name, draft) {
  if (!guildId || !name?.trim()) return null;
  const data = read();
  data.guilds ||= {};
  const list = data.guilds[guildId] ||= [];
  const cleanName = name.trim().slice(0, 80);
  const existing = list.find(item => item.name.toLowerCase() === cleanName.toLowerCase());
  const item = {
    id: existing?.id || randomUUID().replaceAll("-", "").slice(0, 16),
    name: cleanName,
    title: String(draft.title || "").slice(0, 256),
    description: String(draft.description || "").slice(0, 4096),
    color: String(draft.color || "E8A8D8").replace(/^#/, "").slice(0, 6),
    image: String(draft.image || "").slice(0, 1000),
    thumbnail: String(draft.thumbnail || "").slice(0, 1000),
    url: String(draft.url || "").slice(0, 1000),
    author: String(draft.author || "").slice(0, 256),
    authorUrl: String(draft.authorUrl || "").slice(0, 1000),
    footer: String(draft.footer || "").slice(0, 2048),
    timestamp: Boolean(draft.timestamp),
    fields: Array.isArray(draft.fields) ? draft.fields.slice(0, 25) : [],
    buttons: Array.isArray(draft.buttons) ? draft.buttons.slice(0, 5) : [],
    updatedAt: Date.now()
  };
  if (existing) Object.assign(existing, item);
  else {
    if (list.length >= 50) return null;
    list.push(item);
  }
  return write(data) ? item : null;
}

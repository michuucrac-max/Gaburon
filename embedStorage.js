import fs from "node:fs";
import { EmbedBuilder } from "discord.js";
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
    authorIcon: String(draft.authorIcon || "").slice(0, 1000),
    footer: String(draft.footer || "").slice(0, 2048),
    footerIcon: String(draft.footerIcon || "").slice(0, 1000),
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


export const EMBED_PLACEHOLDERS = [
  ["{server}", "Nombre del servidor"], ["{serverId}", "ID del servidor"], ["{serverIcon}", "Icono del servidor"],
  ["{memberCount}", "Cantidad de miembros"], ["{channel}", "Mención del canal"], ["{channelName}", "Nombre del canal"],
  ["{channelId}", "ID del canal"], ["{member}", "Mención del miembro"], ["{user}", "Mención del usuario"],
  ["{username}", "Nombre de usuario"], ["{displayName}", "Nombre visible"], ["{userId}", "ID del usuario"],
  ["{avatar}", "Avatar del usuario"], ["{role}", "Mención del rol configurado"], ["{date}", "Fecha actual"],
  ["{time}", "Hora actual"], ["{ticketNumber}", "Número del ticket"], ["{ticketType}", "Tipo de ticket"],
  ["{ticketDescription}", "Descripción del ticket"], ["{moderator}", "Mención del moderador"],
  ["{moderatorName}", "Nombre del moderador"], ["{reason}", "Motivo de la acción"]
];

export function applyEmbedPlaceholders(template, context = {}) {
  const { guild = null, channel = null, member = null, roleId = null, extra = {} } = context;
  const user = member?.user || member;
  const now = new Date();
  const values = {
    server: guild?.name || "", serverName: guild?.name || "", serverId: guild?.id || "",
    serverIcon: guild?.iconURL?.({ extension: "png", size: 256 }) || "",
    memberCount: String(guild?.memberCount ?? 0),
    channel: channel?.id ? "<#" + channel.id + ">" : (channel?.name ? "#" + channel.name : ""),
    channelName: channel?.name || "", channelId: channel?.id || "",
    member: user?.id ? "<@" + user.id + ">" : "", user: user?.id ? "<@" + user.id + ">" : "",
    username: user?.username || "", displayName: member?.displayName || user?.globalName || user?.username || "",
    userId: user?.id || "", avatar: user?.displayAvatarURL?.({ extension: "png", size: 256 }) || "",
    role: roleId ? "<@&" + roleId + ">" : "",
    date: now.toLocaleDateString("es-CO"), time: now.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" }),
    ticketNumber: "", ticketType: "", ticketDescription: "", moderator: "", moderatorName: "", reason: "",
    ...extra
  };
  const lookup = Object.fromEntries(Object.entries(values).map(([key, value]) => [key.toLowerCase(), String(value ?? "")]));
  return String(template ?? "").replace(/\{([a-z][a-z0-9]*)\}/gi, (match, key) =>
    Object.prototype.hasOwnProperty.call(lookup, key.toLowerCase()) ? lookup[key.toLowerCase()] : match
  );
}

export function buildSavedEmbed(saved = {}, context = {}) {
  const text = value => applyEmbedPlaceholders(value, context);
  const rawColor = String(saved.color || "596B83").replace(/^#/, "");
  const color = /^[0-9a-f]{6}$/i.test(rawColor) ? Number.parseInt(rawColor, 16) : 0x596B83;
  const embed = new EmbedBuilder().setColor(color);
  const title = text(saved.title || ""), description = text(saved.description || "");
  if (title) embed.setTitle(title.slice(0, 256));
  if (description) embed.setDescription(description.slice(0, 4096));
  const url = text(saved.url || ""), image = text(saved.image || ""), thumbnail = text(saved.thumbnail || "");
  if (/^https:\/\//i.test(url)) embed.setURL(url);
  if (/^https:\/\//i.test(image)) embed.setImage(image);
  if (/^https:\/\//i.test(thumbnail)) embed.setThumbnail(thumbnail);
  const author = text(saved.author || "");
  if (author) {
    const authorUrl = text(saved.authorUrl || ""), authorIcon = text(saved.authorIcon || "");
    embed.setAuthor({ name: author.slice(0, 256), ...( /^https:\/\//i.test(authorUrl) ? { url: authorUrl } : {}), ...( /^https:\/\//i.test(authorIcon) ? { iconURL: authorIcon } : {}) });
  }
  const footer = text(saved.footer || "");
  if (footer) {
    const footerIcon = text(saved.footerIcon || "");
    embed.setFooter({ text: footer.slice(0, 2048), ...( /^https:\/\//i.test(footerIcon) ? { iconURL: footerIcon } : {}) });
  }
  if (saved.timestamp) embed.setTimestamp();
  if (Array.isArray(saved.fields) && saved.fields.length) {
    const fields = saved.fields.slice(0, 25).filter(f => f && String(f.name || "").trim() && String(f.value || "").trim()).map(f => ({
      name: text(f.name).slice(0, 256), value: text(f.value).slice(0, 1024), inline: Boolean(f.inline)
    }));
    if (fields.length) embed.addFields(fields);
  }
  return embed;
}

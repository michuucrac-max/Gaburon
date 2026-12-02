import fs from "node:fs";
import path from "node:path";
import {
  SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ChannelType
} from "discord.js";

const FILE = path.resolve("./logs-config.json");
const EVENT_DEFAULTS = { messages: true, members: true, moderation: true, channels: true, roles: true, voice: false };
function load() {
  try { const parsed=JSON.parse(fs.readFileSync(FILE,"utf8")); return parsed && typeof parsed==="object" ? parsed : {guilds:{}}; }
  catch { return {guilds:{}}; }
}
const store=load();
function save() {
  const temp=FILE+".tmp";
  fs.writeFileSync(temp,JSON.stringify(store,null,2),"utf8");
  fs.renameSync(temp,FILE);
}
function config(guildId) {
  store.guilds ||= {};
  store.guilds[guildId] ||= { channelId:null, enabled:true, events:{...EVENT_DEFAULTS} };
  const c=store.guilds[guildId];
  c.events={...EVENT_DEFAULTS,...(c.events||{})};
  return c;
}
const admin=i=>Boolean(i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)||i.memberPermissions?.has(PermissionFlagsBits.Administrator));
const embed=(title,description,color=0xE8A8D8)=>new EmbedBuilder().setColor(color).setTitle(title).setDescription(description).setTimestamp().setFooter({text:"Gaburon • Registro de actividad"});
export const loggingSlashCommands=[
  new SlashCommandBuilder().setName("logs").setDescription("Configurar los registros de actividad del servidor")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand(s=>s.setName("configurar").setDescription("Elegir canal y eventos que se registrarán")
      .addChannelOption(o=>o.setName("canal").setDescription("Canal donde se enviarán los logs").addChannelTypes(ChannelType.GuildText).setRequired(false))
      .addBooleanOption(o=>o.setName("mensajes").setDescription("Registrar mensajes editados y eliminados").setRequired(false))
      .addBooleanOption(o=>o.setName("miembros").setDescription("Registrar entradas, salidas y cambios de miembros").setRequired(false))
      .addBooleanOption(o=>o.setName("moderacion").setDescription("Registrar baneos y desbaneos").setRequired(false))
      .addBooleanOption(o=>o.setName("canales").setDescription("Registrar creación, eliminación y cambios de canales").setRequired(false))
      .addBooleanOption(o=>o.setName("roles").setDescription("Registrar creación, eliminación y cambios de roles").setRequired(false))
      .addBooleanOption(o=>o.setName("voz").setDescription("Registrar entradas y salidas de canales de voz").setRequired(false)))
    .addSubcommand(s=>s.setName("estado").setDescription("Ver la configuración actual de logs"))
    .addSubcommand(s=>s.setName("desactivar").setDescription("Desactivar todos los registros"))
    .toJSON()
];
export function setLogsChannel(guildId, channelId) { const c=config(guildId); c.channelId=channelId; c.enabled=true; save(); }
export async function handleLogsInteraction(i) {
  if(!i.isChatInputCommand()||i.commandName!=="logs") return false;
  if(!i.guild){await i.reply({content:"Usá este comando dentro de un servidor.",ephemeral:true});return true;}
  if(!admin(i)){await i.reply({content:"Necesitás el permiso Gestionar servidor.",ephemeral:true});return true;}
  const c=config(i.guild.id),sub=i.options.getSubcommand();
  if(sub==="configurar"){
    const channel=i.options.getChannel("canal");
    if(channel)c.channelId=channel.id;
    if(!c.channelId){await i.reply({content:"Primero seleccioná el canal donde se publicarán los registros.",ephemeral:true});return true;}
    for(const key of Object.keys(EVENT_DEFAULTS)){const value=i.options.getBoolean(key);if(value!==null)c.events[key]=value;}
    c.enabled=true;save();
    await i.reply({embeds:[embed("🧾 Logs configurados","Canal: <#"+c.channelId+">\n"+Object.entries(c.events).map(([k,v])=>(v?"🟢 ":"⚪ ")+({messages:"Mensajes",members:"Miembros",moderation:"Moderación",channels:"Canales",roles:"Roles",voice:"Voz"}[k])).join("\n"))],ephemeral:true});
  } else if(sub==="desactivar"){
    c.enabled=false;save();await i.reply({content:"Los registros automáticos quedaron desactivados. La configuración se conserva.",ephemeral:true});
  } else {
    await i.reply({embeds:[embed("🧾 Estado de logs", "Estado: **"+(c.enabled?"Activados":"Desactivados")+"**\nCanal: "+(c.channelId?"<#"+c.channelId+">":"Sin configurar")+"\n"+Object.entries(c.events).map(([k,v])=>(v?"🟢 ":"⚪ ")+({messages:"Mensajes",members:"Miembros",moderation:"Moderación",channels:"Canales",roles:"Roles",voice:"Voz"}[k])).join("\n"))],ephemeral:true});
  }
  return true;
}
async function write(guild,key,title,description,color=0xE8A8D8){
  if(!guild)return;
  const c=config(guild.id);if(!c.enabled||!c.events[key]||!c.channelId)return;
  const channel=await guild.channels.fetch(c.channelId).catch(()=>null);
  if(channel?.isTextBased())await channel.send({embeds:[embed(title,description,color)]}).catch(()=>{});
}
const cut=(s,n=900)=>String(s||"").slice(0,n)||"(vacío)";
export async function logMessageDelete(message){
  if(!message.guild||message.author?.bot)return;
  await write(message.guild,"messages","🗑️ Mensaje eliminado","Autor: "+(message.author?message.author.tag+" ("+message.author.id+")":"desconocido")+"\nCanal: <#"+message.channelId+">\nContenido:\n"+cut(message.content));
}
export async function logMessageUpdate(oldMessage,newMessage){
  if(!newMessage.guild||newMessage.author?.bot||oldMessage.content===newMessage.content)return;
  await write(newMessage.guild,"messages","✏️ Mensaje editado","Autor: "+(newMessage.author?.tag||"desconocido")+" ("+newMessage.author?.id+")\nCanal: <#"+newMessage.channelId+">\nAntes:\n"+cut(oldMessage.content)+"\nDespués:\n"+cut(newMessage.content));
}
export async function logMemberAdd(member){await write(member.guild,"members","📥 Miembro nuevo",member.user.tag+" ("+member.id+")\nMiembros actuales: "+member.guild.memberCount);}
export async function logMemberRemove(member){await write(member.guild,"members","📤 Miembro salió",member.user.tag+" ("+member.id+")\nMiembros actuales: "+member.guild.memberCount);}
export async function logMemberUpdate(oldMember,newMember){
  if(oldMember.nickname!==newMember.nickname)await write(newMember.guild,"members","📝 Apodo actualizado",newMember.user.tag+" ("+newMember.id+")\nAntes: "+(oldMember.nickname||"Sin apodo")+"\nAhora: "+(newMember.nickname||"Sin apodo"));
  const before=oldMember.roles.cache,after=newMember.roles.cache;
  const added=after.filter(r=>!before.has(r.id)&&r.id!==newMember.guild.id).map(r=>r.name);
  const removed=before.filter(r=>!after.has(r.id)&&r.id!==newMember.guild.id).map(r=>r.name);
  if(added.length||removed.length)await write(newMember.guild,"roles","🎭 Roles de miembro modificados",newMember.user.tag+" ("+newMember.id+")\nAñadidos: "+(added.join(", ")||"ninguno")+"\nRetirados: "+(removed.join(", ")||"ninguno"));
}
export async function logBanAdd(ban){await write(ban.guild,"moderation","🔨 Usuario baneado",ban.user.tag+" ("+ban.user.id+")\nMotivo: "+(ban.reason||"No especificado"),0xD96C6C);}
export async function logBanRemove(ban){await write(ban.guild,"moderation","🔓 Usuario desbaneado",ban.user.tag+" ("+ban.user.id+")");}
export async function logChannelCreate(channel){if(channel.guild)await write(channel.guild,"channels","📁 Canal creado","#"+channel.name+" ("+channel.id+")");}
export async function logChannelDelete(channel){if(channel.guild)await write(channel.guild,"channels","🗑️ Canal eliminado","#"+channel.name+" ("+channel.id+")",0xD96C6C);}
export async function logChannelUpdate(oldChannel,newChannel){
  if(!newChannel.guild)return;const changes=[];if(oldChannel.name!==newChannel.name)changes.push("Nombre: "+oldChannel.name+" → "+newChannel.name);if(oldChannel.parentId!==newChannel.parentId)changes.push("Categoría modificada");if(oldChannel.topic!==newChannel.topic)changes.push("Tema modificado");if(changes.length)await write(newChannel.guild,"channels","🛠️ Canal actualizado","#"+newChannel.name+"\n"+changes.join("\n"));
}
export async function logRoleCreate(role){await write(role.guild,"roles","🎭 Rol creado",role.name+" ("+role.id+")");}
export async function logRoleDelete(role){await write(role.guild,"roles","🗑️ Rol eliminado",role.name+" ("+role.id+")",0xD96C6C);}
export async function logRoleUpdate(oldRole,newRole){
  const changes=[];if(oldRole.name!==newRole.name)changes.push("Nombre: "+oldRole.name+" → "+newRole.name);if(oldRole.color!==newRole.color)changes.push("Color modificado");if(oldRole.permissions.bitfield!==newRole.permissions.bitfield)changes.push("Permisos modificados");if(changes.length)await write(newRole.guild,"roles","🛠️ Rol actualizado",newRole.name+"\n"+changes.join("\n"));
}
export async function logVoiceStateUpdate(oldState,newState){
  const member=newState.member||oldState.member;if(!member)return;
  if(oldState.channelId===newState.channelId)return;
  const from=oldState.channel?.name||"fuera del canal",to=newState.channel?.name||"fuera del canal";
  await write(newState.guild||oldState.guild,"voice","🔊 Movimiento de voz",member.user.tag+"\n"+from+" → "+to);
}

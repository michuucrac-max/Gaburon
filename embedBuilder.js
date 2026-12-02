import {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, ModalBuilder,
  TextInputBuilder, TextInputStyle, SlashCommandBuilder, PermissionFlagsBits
} from "discord.js";
import { saveEmbedTemplate, buildSavedEmbed, EMBED_PLACEHOLDERS } from "./embedStorage.js";

const drafts = new Map();
const PREFIX = "gaburon_embed";
const COLORS = { panel: 0x596B83, accent: 0xA9B7C9 };

export const embedSlashCommands = [
  new SlashCommandBuilder().setName("embed").setDescription("Construir y administrar embeds").setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addSubcommand(s => s.setName("create").setDescription("Abrir el constructor visual"))
    .addSubcommand(s => s.setName("edit").setDescription("Editar un embed de Gaburon").addStringOption(o => o.setName("mensaje").setDescription("ID del mensaje").setRequired(true)).addStringOption(o => o.setName("titulo").setDescription("Nuevo título").setMaxLength(256)).addStringOption(o => o.setName("descripcion").setDescription("Nueva descripción").setMaxLength(4096)))
    .addSubcommand(s => s.setName("delete").setDescription("Eliminar un embed de Gaburon").addStringOption(o => o.setName("mensaje").setDescription("ID del mensaje").setRequired(true)))
    .toJSON(),
  new SlashCommandBuilder().setName("placeholders").setDescription("Ver las variables disponibles para embeds y mensajes").setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages).toJSON()
];

function freshDraft() {
  return { title:"", description:"", color:"596B83", url:"", image:"", thumbnail:"", author:"", authorUrl:"", authorIcon:"", footer:"", footerIcon:"", timestamp:false, fields:[], buttons:[] };
}
function makeEmbed(d, context = {}) {
  const embed = buildSavedEmbed(d, context);
  if (!d.title && !d.description && !d.fields?.length) embed.setDescription("Usa los controles para completar tu embed.");
  return embed;
}
function interactionContext(i) {
  return { guild: i.guild || null, channel: i.channel || null, member: i.member || i.user || null };
}
function placeholderHelp() {
  return EMBED_PLACEHOLDERS.map(([token, description]) => "`" + token + "` — " + description).join("\n");
}
function rows(id) {
  const b=(action,label,style=ButtonStyle.Secondary)=>new ButtonBuilder().setCustomId(PREFIX+":"+id+":"+action).setLabel(label).setStyle(style);
  return [
    new ActionRowBuilder().addComponents(b("title","Título"),b("description","Descripción"),b("color","Color"),b("image","Imagen"),b("thumbnail","Miniatura")),
    new ActionRowBuilder().addComponents(b("author","Autor"),b("footer","Pie"),b("fields","Campos"),b("url","URL"),b("timestamp","Marca de tiempo")),
    new ActionRowBuilder().addComponents(b("button","Botón de enlace"),b("placeholders","Variables"),b("preview","Vista previa"),b("save","Guardar plantilla",ButtonStyle.Primary),b("publish","Publicar",ButtonStyle.Success))
  ];
}
function modal(id, action, draft) {
  const m=new ModalBuilder().setCustomId(PREFIX+"_modal:"+id+":"+action).setTitle("Gaburon · "+action);
  const field=(key,label,style=TextInputStyle.Short,max=1000,required=false,value="")=>{
    const input=new TextInputBuilder().setCustomId(key).setLabel(label).setStyle(style).setMaxLength(max).setRequired(required);
    if(value) input.setValue(String(value).slice(0,max));
    return new ActionRowBuilder().addComponents(input);
  };
  if(action==="save") m.addComponents(field("name","Nombre de la plantilla",TextInputStyle.Short,80,true));
  else if(action==="fields") m.addComponents(field("value","Campos: nombre | valor | inline (uno por línea)",TextInputStyle.Paragraph,4000,false,draft.fields.map(f=>f.name+" | "+f.value+" | "+(f.inline?"true":"false")).join("\n")));
  else if(action==="button") m.addComponents(field("label","Texto del botón",TextInputStyle.Short,80,true),field("url","URL HTTPS",TextInputStyle.Short,500,true));
  else if(action==="author") m.addComponents(field("value","Nombre del autor",TextInputStyle.Short,256,false,draft.author),field("url","URL del autor (opcional)",TextInputStyle.Short,500,false,draft.authorUrl),field("icon","Icono HTTPS del autor",TextInputStyle.Short,500,false,draft.authorIcon));
  else if(action==="footer") m.addComponents(field("value","Texto del pie",TextInputStyle.Short,2048,false,draft.footer),field("icon","Icono HTTPS del pie",TextInputStyle.Short,500,false,draft.footerIcon));
  else {
    const map={title:["Título",TextInputStyle.Short,256,draft.title],description:["Descripción",TextInputStyle.Paragraph,4000,draft.description],color:["Color hexadecimal",TextInputStyle.Short,7,draft.color],image:["Imagen HTTPS",TextInputStyle.Short,500,draft.image],thumbnail:["Miniatura HTTPS",TextInputStyle.Short,500,draft.thumbnail],footer:["Texto del pie",TextInputStyle.Short,2048,draft.footer],url:["URL del título (HTTPS)",TextInputStyle.Short,500,draft.url]};
    const [label,style,max,value]=map[action]||["Valor",TextInputStyle.Short,1000,""];
    m.addComponents(field("value",label,style,max,false,value));
  }
  return m;
}
function validHttps(value) {
  if (!value) return true;
  try { return new URL(value).protocol==="https:"; } catch { return false; }
}
async function showDraft(interaction,id,contentText="Constructor de embeds de Gaburon. Usa los controles para editar y publicar.") {
  const d=drafts.get(id);
  await interaction.reply({content:contentText,embeds:[makeEmbed(d,interactionContext(interaction))],components:rows(id),ephemeral:true});
}
export async function handleEmbedBuilderInteraction(i) {
  if (!i.isChatInputCommand() && !i.isButton() && !i.isModalSubmit()) return false;
  if (i.isChatInputCommand() && i.commandName==="placeholders") {
    if (!i.guild || !i.memberPermissions?.has(PermissionFlagsBits.ManageMessages)) { await i.reply({content:"Necesitas Gestionar mensajes para consultar las variables.",ephemeral:true}); return true; }
    await i.reply({content:"**Variables disponibles para embeds y mensajes:**\n"+placeholderHelp(),ephemeral:true}); return true;
  }
  if (i.isChatInputCommand() && i.commandName==="embed") {
    if (!i.guild || !i.memberPermissions?.has(PermissionFlagsBits.ManageMessages)) {
      await i.reply({content:"Necesitas Gestionar mensajes para administrar embeds.",ephemeral:true}); return true;
    }
    const sub=i.options.getSubcommand();
    if(sub==="create") {
      const d=freshDraft(); drafts.set(i.user.id,d);
      await showDraft(i,i.user.id); return true;
    }
    const id=i.options.getString("mensaje",true);
    const message=await i.channel.messages.fetch(id).catch(()=>null);
    if(!message || message.author.id!==i.client.user.id || !message.embeds.length) {
      await i.reply({content:"Solo puedo modificar mensajes con embeds publicados por Gaburon en este canal.",ephemeral:true}); return true;
    }
    if(sub==="delete") {
      await message.delete().catch(()=>null);
      await i.reply({content:"Embed eliminado.",ephemeral:true}); return true;
    }
    const old=message.embeds[0].toJSON();
    const d={...freshDraft(),title:i.options.getString("titulo")??old.title??"",description:i.options.getString("descripcion")??old.description??"",color:(old.color??COLORS.panel).toString(16).padStart(6,"0"),url:old.url??"",image:old.image?.url??"",thumbnail:old.thumbnail?.url??"",footer:old.footer?.text??"",author:old.author?.name??""};
    await message.edit({embeds:[makeEmbed(d,interactionContext(i))]});
    await i.reply({content:"Embed actualizado.",ephemeral:true}); return true;
  }
  if(i.isButton() && i.customId.startsWith(PREFIX+":")) {
    const [,owner,action]=i.customId.split(":");
    if(i.user.id!==owner){await i.reply({content:"Este constructor pertenece a otra persona.",ephemeral:true});return true;}
    const d=drafts.get(owner);
    if(!d){await i.reply({content:"La sesión expiró. Ejecuta /embed create de nuevo.",ephemeral:true});return true;}
    if(action==="placeholders"){await i.reply({content:"**Variables disponibles:**\n"+placeholderHelp(),ephemeral:true});return true;}
    if(action==="preview"){await i.update({embeds:[makeEmbed(d,interactionContext(i))],components:rows(owner)});return true;}
    if(action==="timestamp"){d.timestamp=!d.timestamp;await i.update({embeds:[makeEmbed(d,interactionContext(i))],components:rows(owner)});return true;}
    if(action==="publish"){
      const components=d.buttons.length?[new ActionRowBuilder().addComponents(d.buttons.slice(0,5).map(x=>new ButtonBuilder().setLabel(x.label).setStyle(ButtonStyle.Link).setURL(x.url)))]:[];
      await i.channel.send({embeds:[makeEmbed(d,interactionContext(i))],components});
      await i.update({content:"Embed publicado.",embeds:[makeEmbed(d,interactionContext(i))],components:[]});drafts.delete(owner);return true;
    }
    await i.showModal(modal(owner,action,d));return true;
  }
  if(i.isModalSubmit() && i.customId.startsWith(PREFIX+"_modal:")) {
    const [,owner,action]=i.customId.split(":");
    if(i.user.id!==owner){await i.reply({content:"Este constructor pertenece a otra persona.",ephemeral:true});return true;}
    const d=drafts.get(owner);
    if(!d){await i.reply({content:"La sesión expiró. Ejecuta /embed create de nuevo.",ephemeral:true});return true;}
    if(action==="save"){
      const saved=saveEmbedTemplate(i.guildId,i.fields.getTextInputValue("name"),d);
      if(!saved){await i.reply({content:"No se pudo guardar la plantilla; revisa el nombre o el límite de plantillas.",ephemeral:true});return true;}
    } else if(action==="fields"){
      const raw=i.fields.getTextInputValue("value");
      const fields=raw.split("\n").map(line=>line.split("|").map(x=>x.trim())).filter(x=>x[0]&&x[1]).slice(0,25);
      d.fields=fields.map(([name,value,inline])=>({name,value,inline:/^(true|sí|si|1)$/i.test(inline||"")}));
    } else if(action==="button"){
      const label=i.fields.getTextInputValue("label").trim(),url=i.fields.getTextInputValue("url").trim();
      if(!validHttps(url)||d.buttons.length>=5){await i.reply({content:"Usa una URL HTTPS válida. El máximo es cinco botones.",ephemeral:true});return true;}
      d.buttons.push({label,url});
    } else if(action==="author"){
      d.author=i.fields.getTextInputValue("value").trim();d.authorUrl=i.fields.getTextInputValue("url").trim();d.authorIcon=i.fields.getTextInputValue("icon").trim();
      if(!validHttps(d.authorUrl)||!validHttps(d.authorIcon)){await i.reply({content:"Las URL del autor deben ser HTTPS.",ephemeral:true});return true;}
    } else if(action==="footer"){
      d.footer=i.fields.getTextInputValue("value").trim();d.footerIcon=i.fields.getTextInputValue("icon").trim();
      if(!validHttps(d.footerIcon)){await i.reply({content:"La URL del icono del pie debe ser HTTPS.",ephemeral:true});return true;}
    } else {
      const value=i.fields.getTextInputValue("value").trim();
      if(action==="color"&&!/^#?[0-9a-f]{6}$/i.test(value)){await i.reply({content:"El color debe tener seis caracteres hexadecimales.",ephemeral:true});return true;}
      if(["image","thumbnail","url"].includes(action)&&!validHttps(value)){await i.reply({content:"La dirección debe ser una URL HTTPS válida.",ephemeral:true});return true;}
      if(action==="title")d.title=value;
      if(action==="description")d.description=value;
      if(action==="color")d.color=value.replace(/^#/,"");
      if(action==="image")d.image=value;
      if(action==="thumbnail")d.thumbnail=value;
      if(action==="footer")d.footer=value;
      if(action==="url")d.url=value;
    }
    await i.update({content:action==="save"?"Plantilla guardada en la biblioteca de Gaburon.":"Cambios guardados en el borrador.",embeds:[makeEmbed(d,interactionContext(i))],components:rows(owner)});
    return true;
  }
  return false;
}

/* ==========================
          IMPORTS
========================== */
import fs from "fs";
import http from "http";
import express from "express";

import {
  Client,
  GatewayIntentBits,
  Events,
  SlashCommandBuilder,
  Partials,
  ActivityType
} from "discord.js";

import {
    executeLogic,
    ensureCounterChannel,
    config,
    sendWelcome,
    sendFarewell,
    handleBoost,
    handleAutoModMessage
} from "./logic.js";

import { flushConfigToGitHub } from "./githubStorage.js";
import { loggingSlashCommands, handleLogsInteraction, logMessageDelete, logMessageUpdate, logMemberAdd, logMemberRemove, logMemberUpdate, logBanAdd, logBanRemove, logChannelCreate, logChannelDelete, logChannelUpdate, logRoleCreate, logRoleDelete, logRoleUpdate, logVoiceStateUpdate } from "./loggingFeatures.js";
import { serverToolSlashCommands, handleServerToolsSlash, handleServerToolsMessage, handleServerToolsMemberAdd, handleServerToolsMemberRemove, handleServerToolsMemberUpdate, handleServerToolsBanChange, startServerTools } from "./serverToolsFeatures.js";
import { ticketsSlashCommands, handleTicketsInteraction } from "./ticketFeatures.js";
import { embedSlashCommands, handleEmbedBuilderInteraction } from "./embedBuilder.js";
import { registerDashboard, startCommunityFeatures, handleCommunityMessage, handleBumpMessage, handleDashboardInteraction, handleAutoReactInteraction, handleVerificationInteraction, handleGuildMemberAdd, handleGuildMemberRemove, handleGuildMemberUpdate, handleInteractionRoleReaction } from "./communityFeatures.js";

/* ==========================
           CONFIG
========================== */
const TOKEN = process.env.TOKEN;
const PORT = process.env.PORT || 3001;

/* ==========================
           CLIENT
========================== */
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildInvites,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction]
});

/* ==========================
           EXPRESS
========================== */
const app = express();
app.get("/", (_, res) => res.send("Gaburon operativo."));
app.get("/ping", (_, res) => res.send("OK"));
app.listen(PORT, () => console.log(`🌐 Servidor iniciado (${PORT})`));

setInterval(() => { http.get(`http://localhost:${PORT}/ping`).on("error", () => {}); }, 1000 * 60 * 5);

/* ==========================
      GITHUB BACKUP
========================== */

let backupRunning = false;


async function backupGaburon() {

    if (backupRunning)
        return;


    backupRunning = true;


    try {

        const saved =
            await flushConfigToGitHub();


        if (saved) {

            console.log(
                "☁️ Configuración respaldada correctamente."
            );

        }

    } catch (error) {

        console.error(
            "❌ Error en respaldo de GitHub:",
            error
        );

    } finally {

        backupRunning = false;

    }

}


/*
 * Primer respaldo después de
 * que el bot tenga tiempo de iniciar.
 */

setTimeout(

    async () => {

        await backupGaburon();

    },

    30 * 1000

);


/*
 * Comprobar cambios cada 10 minutos.
 */

setInterval(

    async () => {

        await backupGaburon();

    },

    10 * 60 * 1000

);

/* ==========================
        CARGAR CMD.JSON
========================== */
const cmdData = JSON.parse(fs.readFileSync("./cmd.json", "utf8"));
const commands = [];

for (const cmd of cmdData) {
  const builder = new SlashCommandBuilder()
    .setName(cmd.name)
    .setDescription(cmd.description);

  /* =========================================================
     🧩 OPCIONES Y SUBCOMANDOS
     ========================================================= */

  if (cmd.subcommands) {

    for (const subcommand of cmd.subcommands) {

      builder.addSubcommand(sub => {

        sub
          .setName(subcommand.name)
          .setDescription(subcommand.description);

        if (subcommand.options) {

          for (const option of subcommand.options) {

            switch (option.type) {

              case "string":

                sub.addStringOption(o =>
                  o
                    .setName(option.name)
                    .setDescription(option.description)
                    .setRequired(option.required ?? false)
                );

                break;

              case "user":

                sub.addUserOption(o =>
                  o
                    .setName(option.name)
                    .setDescription(option.description)
                    .setRequired(option.required ?? false)
                );

                break;

              case "channel":

                sub.addChannelOption(o =>
                  o
                    .setName(option.name)
                    .setDescription(option.description)
                    .setRequired(option.required ?? false)
                );

                break;

              case "boolean":

                sub.addBooleanOption(o =>
                  o
                    .setName(option.name)
                    .setDescription(option.description)
                    .setRequired(option.required ?? false)
                );

                break;

              case "integer":

                sub.addIntegerOption(o =>
                  o
                    .setName(option.name)
                    .setDescription(option.description)
                    .setRequired(option.required ?? false)
                );

                break;

              case "number":

                sub.addNumberOption(o =>
                  o
                    .setName(option.name)
                    .setDescription(option.description)
                    .setRequired(option.required ?? false)
                );

                break;

              case "role":

                sub.addRoleOption(o =>
                  o
                    .setName(option.name)
                    .setDescription(option.description)
                    .setRequired(option.required ?? false)
                );

                break;

              case "mentionable":

                sub.addMentionableOption(o =>
                  o
                    .setName(option.name)
                    .setDescription(option.description)
                    .setRequired(option.required ?? false)
                );

                break;

              case "attachment":

                sub.addAttachmentOption(o =>
                  o
                    .setName(option.name)
                    .setDescription(option.description)
                    .setRequired(option.required ?? false)
                );

                break;

            }

          }

        }

        return sub;

      });

    }

  } else if (cmd.options) {

    for (const option of cmd.options) {

      switch (option.type) {

        case "string":

          builder.addStringOption(o =>
            o
              .setName(option.name)
              .setDescription(option.description)
              .setRequired(option.required ?? false)
          );

          break;

        case "user":

          builder.addUserOption(o =>
            o
              .setName(option.name)
              .setDescription(option.description)
              .setRequired(option.required ?? false)
          );

          break;

        case "channel":

          builder.addChannelOption(o =>
            o
              .setName(option.name)
              .setDescription(option.description)
              .setRequired(option.required ?? false)
          );

          break;

        case "boolean":

          builder.addBooleanOption(o =>
            o
              .setName(option.name)
              .setDescription(option.description)
              .setRequired(option.required ?? false)
          );

          break;

        case "integer":

          builder.addIntegerOption(o =>
            o
              .setName(option.name)
              .setDescription(option.description)
              .setRequired(option.required ?? false)
          );

          break;

        case "number":

          builder.addNumberOption(o =>
            o
              .setName(option.name)
              .setDescription(option.description)
              .setRequired(option.required ?? false)
          );

          break;

        case "role":

          builder.addRoleOption(o =>
            o
              .setName(option.name)
              .setDescription(option.description)
              .setRequired(option.required ?? false)
          );

          break;

        case "mentionable":

          builder.addMentionableOption(o =>
            o
              .setName(option.name)
              .setDescription(option.description)
              .setRequired(option.required ?? false)
          );

          break;

        case "attachment":

          builder.addAttachmentOption(o =>
            o
              .setName(option.name)
              .setDescription(option.description)
              .setRequired(option.required ?? false)
          );

          break;

      }

    }

  }

  commands.push(builder.toJSON());
}

// Herramientas administrativas migradas desde Molly.
commands.push(...serverToolSlashCommands, ...ticketsSlashCommands, ...embedSlashCommands, ...loggingSlashCommands);

/* ==========================
      ESTADOS ROTATIVOS
========================== */
const presenceMessages = [
  () => ({ name: `${client.guilds.cache.size} servidores bajo supervisión`, type: ActivityType.Watching }),
  () => ({ name: "seguridad y moderación", type: ActivityType.Watching }),
  () => ({ name: "el panel administrativo", type: ActivityType.Watching }),
  () => ({ name: "tickets y solicitudes de soporte", type: ActivityType.Listening }),
  () => ({ name: "herramientas de protección", type: ActivityType.Playing }),
  () => ({ name: "verificación y control de acceso", type: ActivityType.Watching })
];
let presenceIndex = 0;

function rotatePresence() {
  if (!client.user) return;
  const activity = presenceMessages[presenceIndex % presenceMessages.length]();
  client.user.setPresence({
    activities: [activity],
    status: "online"
  });
  presenceIndex = (presenceIndex + 1) % presenceMessages.length;
}

/* ==========================
            READY
========================== */
client.once(Events.ClientReady, async () => {
  console.clear();
  console.log("========================================");
  console.log("🛡️ Iniciando Gaburon...");
  console.log("========================================");

  try {
    console.log(`✅ Bot conectado: ${client.user.tag}`);
    rotatePresence();
    setInterval(rotatePresence, 45 * 1000);
    console.log("========================================");
    startServerTools(client);
    await registerDashboard(client, commands);
    startCommunityFeatures(client);

    // Actualizar contadores al iniciar en todas las guilds
    for (const guild of client.guilds.cache.values()) {
      try {
        await updateCounters(guild);
      } catch (err) {
        console.error(`Error actualizando contadores en guild ${guild.id}:`, err);
      }
    }
  } catch (err) {
    console.error("❌ Error registrando comandos:", err);
  }
});

/* ==========================
        INTERACCIONES
========================== */
client.on(Events.InteractionCreate, async interaction => {
  try {
    if (await handleLogsInteraction(interaction)) return;
    if (await handleEmbedBuilderInteraction(interaction)) return;
    if (await handleDashboardInteraction(interaction)) return;
    if (await handleVerificationInteraction(interaction)) return;
    if (await handleAutoReactInteraction(interaction)) return;
    if (await handleServerToolsSlash(interaction)) return;
    if (await handleTicketsInteraction(interaction)) return;
    await executeLogic(interaction, client);
  } catch (err) {
    console.error("❌ Error en una interacción:", err);
    if (interaction.isRepliable() && !interaction.replied && !interaction.deferred) {
      await interaction.reply({ content: "❌ Ocurrió un error interno al ejecutar esta interacción.", ephemeral: true });
    }
  }
});

/* ==========================
   EVENTOS AUTOMÁTICOS
========================== */
client.on("guildMemberAdd", member => {
  updateCounters(member.guild).catch(err => console.error("guildMemberAdd updateCounters:", err));
});

client.on("guildMemberRemove", member => {
  updateCounters(member.guild).catch(err => console.error("guildMemberRemove updateCounters:", err));
});

async function updateCounters(guild) {
  try {
    const members = await guild.members.fetch();
    const humans = members.filter(m => !m.user.bot).size;
    const bots = members.filter(m => m.user.bot).size;

    await ensureCounterChannel(guild, "humans", "👤 Humanos", humans);
    await ensureCounterChannel(guild, "bots", "🤖 Bots", bots);
  } catch (err) {
    console.error("updateCounters error:", err);
  }
}

/* =========================================================
   🛡️ AUTOMOD — MENSAJES
========================================================= */

client.on(Events.MessageCreate, async message => {

    try {

        await handleAutoModMessage(message);
        await handleServerToolsMessage(message);
        await handleCommunityMessage(message);
        await handleBumpMessage(message);

    } catch (error) {

        console.error(
            "❌ Error procesando AutoMod:",
            error
        );

    }

});

/* ==========================
   EVENTOS DE MIEMBROS
========================== */

// Asegúrate de que los listeners estén registrados ANTES de client.login(token)

client.on(Events.GuildMemberAdd, async member => {
  try {
    console.log(`[EVENT] guildMemberAdd fired guild=${member.guild?.id} user=${member.id}`);

    // Asegurar miembro completo si viene parcial
    if (member.partial) {
      try { member = await member.fetch(); } catch (e) { console.warn("[EVENT] fetch member failed:", e); }
    }

    // Debug: mostrar configuración actual para la guild
    console.log("[EVENT] guild config:", config.channels?.[member.guild.id] ?? {});

    // Actualizar contadores y enviar bienvenida
    await updateCounters(member.guild).catch(err => console.error("guildMemberAdd updateCounters:", err));
    await sendWelcome(member).catch(err => console.error("sendWelcome error:", err));
    await logMemberAdd(member);
    await handleServerToolsMemberAdd(member);
    await handleGuildMemberAdd(member);
  } catch (err) {
    console.error("guildMemberAdd handler error:", err);
  }
});

client.on(Events.GuildMemberRemove, async member => {
  try {
    console.log(`[EVENT] guildMemberRemove fired guild=${member.guild?.id} user=${member.id}`);

    if (member.partial) {
      try { member = await member.fetch(); } catch (e) { /* ignore */ }
    }

    await updateCounters(member.guild).catch(err => console.error("guildMemberRemove updateCounters:", err));
    await sendFarewell(member).catch(err => console.error("sendFarewell error:", err));
    await logMemberRemove(member);
    await handleServerToolsMemberRemove(member);
    await handleGuildMemberRemove(member);
  } catch (err) {
    console.error("guildMemberRemove handler error:", err);
  }
});

client.on(Events.GuildMemberUpdate, async (oldMember, newMember) => {
  try {
    console.log(`[EVENT] guildMemberUpdate fired guild=${newMember.guild?.id} user=${newMember.id}`);

    // Asegurar objetos completos
    if (oldMember?.partial) {
      try { oldMember = await oldMember.fetch(); } catch (e) { /* ignore */ }
    }

    if (newMember?.partial) {
      try { newMember = await newMember.fetch(); } catch (e) { /* ignore */ }
    }

    // Si oldMember no tiene premiumSince, intentar fetch del miembro en la guild
    if (!oldMember?.premiumSince) {
      const fetched = await newMember.guild.members.fetch(newMember.id).catch(() => null);
      if (fetched) oldMember = fetched;
    }

    await handleBoost(oldMember, newMember).catch(err => console.error("handleBoost error:", err));
    await handleServerToolsMemberUpdate(oldMember, newMember);
    await handleGuildMemberUpdate(oldMember, newMember);
    await logMemberUpdate(oldMember, newMember);
  } catch (err) {
    console.error("guildMemberUpdate handler error:", err);
  }
});

client.on(Events.MessageReactionAdd, async (reaction, user) => {
  try {
    if (reaction.partial) reaction = await reaction.fetch();
    await handleInteractionRoleReaction(reaction, user, true);
  } catch (error) { console.error("[GABURON] Error asignando rol por reacción:", error); }
});
client.on(Events.MessageReactionRemove, async (reaction, user) => {
  try {
    if (reaction.partial) reaction = await reaction.fetch();
    await handleInteractionRoleReaction(reaction, user, false);
  } catch (error) { console.error("[GABURON] Error retirando rol por reacción:", error); }
});

client.on(Events.GuildBanAdd, ban => { handleServerToolsBanChange(ban.guild); logBanAdd(ban); });
client.on(Events.GuildBanRemove, ban => { handleServerToolsBanChange(ban.guild); logBanRemove(ban); });
client.on(Events.MessageDelete, message => logMessageDelete(message));
client.on(Events.MessageUpdate, (oldMessage, newMessage) => logMessageUpdate(oldMessage, newMessage));
client.on(Events.ChannelCreate, channel => logChannelCreate(channel));
client.on(Events.ChannelDelete, channel => logChannelDelete(channel));
client.on(Events.ChannelUpdate, (oldChannel, newChannel) => logChannelUpdate(oldChannel, newChannel));
client.on(Events.GuildRoleCreate, role => logRoleCreate(role));
client.on(Events.GuildRoleDelete, role => logRoleDelete(role));
client.on(Events.GuildRoleUpdate, (oldRole, newRole) => logRoleUpdate(oldRole, newRole));
client.on(Events.VoiceStateUpdate, (oldState, newState) => logVoiceStateUpdate(oldState, newState));

/* ==========================
      CIERRE SEGURO
========================== */

async function gracefulShutdown(signal) {

    console.log(
        `🛑 Gaburon recibió ${signal}.`
    );


    try {

        console.log(
            "☁️ Guardando configuración..."
        );


        await flushConfigToGitHub();


    } catch (error) {

        console.error(
            "❌ Error guardando configuración:",
            error
        );

    }


    try {

        client.destroy();

    } catch {}


    process.exit(0);

}


process.on(
    "SIGTERM",
    () => gracefulShutdown("SIGTERM")
);


process.on(
    "SIGINT",
    () => gracefulShutdown("SIGINT")
);

/* ==========================
            LOGIN
========================== */
client.login(TOKEN)
  .then(() => console.log("🔑 Login realizado correctamente."))
  .catch(err => console.error("❌ Error iniciando sesión:", err));

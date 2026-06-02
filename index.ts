import { Events, REST, Routes } from "discord.js";
import client, { commands } from "./client.js";
import { addgame } from "./commands/addgame.js";
import { removegame } from "./commands/removegame.js";
import { listgames } from "./commands/listgames.js";
import { gameinfo } from "./commands/gameinfo.js";
import { setalert } from "./commands/setalert.js";
import { editembed, handleEmbedButton, handleEmbedModal } from "./commands/editembed.js";
import { preview } from "./commands/preview.js";
import { restartbot } from "./commands/restartbot.js";
import { startPoller } from "./poller.js";
import { startPresenceRotation } from "./presence.js";
import { logger } from "../lib/logger.js";

const allCommands = [addgame, removegame, listgames, gameinfo, setalert, editembed, preview, restartbot];

for (const command of allCommands) {
  commands.set(command.data.name, command);
}

export async function startBot() {
  const token    = process.env["DISCORD_BOT_TOKEN"];
  const clientId = process.env["DISCORD_CLIENT_ID"];

  if (!token || !clientId) {
    logger.warn("DISCORD_BOT_TOKEN or DISCORD_CLIENT_ID not set — bot will not start");
    return;
  }

  const rest = new REST().setToken(token);
  try {
    logger.info("Registering slash commands...");
    await rest.put(Routes.applicationCommands(clientId), {
      body: allCommands.map((c) => c.data.toJSON()),
    });
    logger.info("Slash commands registered");
  } catch (err) {
    logger.error({ err }, "Failed to register slash commands");
  }

  client.once(Events.ClientReady, async (readyClient) => {
    logger.info({ tag: readyClient.user.tag }, "RTC PDM bot online");

    try {
      await readyClient.user.setUsername("PD/PDM");
      logger.info("Bot username set to PD/PDM");
    } catch (err) {
      logger.warn({ err }, "Could not set bot username — set it manually in the Developer Portal");
    }

    startPoller();
    startPresenceRotation();
  });

  client.on(Events.InteractionCreate, async (interaction) => {
    if (interaction.isAutocomplete()) {
      const command = commands.get(interaction.commandName) as typeof removegame;
      if (command?.autocomplete) {
        try {
          await command.autocomplete(interaction);
        } catch (err) {
          logger.error({ err }, "Autocomplete error");
        }
      }
      return;
    }

    if (interaction.isButton() && interaction.customId.startsWith("editembed_btn_")) {
      try {
        await handleEmbedButton(interaction);
      } catch (err) {
        logger.error({ err }, "Embed button error");
      }
      return;
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith("editembed_modal_")) {
      try {
        await handleEmbedModal(interaction);
      } catch (err) {
        logger.error({ err }, "Embed modal error");
        if (!interaction.replied) {
          await interaction.reply({ content: "❌ An error occurred.", ephemeral: true });
        }
      }
      return;
    }

    if (!interaction.isChatInputCommand()) return;

    const command = commands.get(interaction.commandName);
    if (!command) return;

    try {
      await command.execute(interaction);
    } catch (err) {
      logger.error({ err, command: interaction.commandName }, "Command error");
      const msg = { content: "❌ An error occurred.", ephemeral: true };
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(msg);
      } else {
        await interaction.reply(msg);
      }
    }
  });

  await client.login(token);
}

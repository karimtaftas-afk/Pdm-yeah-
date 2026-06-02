import {
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
  EmbedBuilder,
} from "discord.js";
import { db } from "@workspace/db";
import { trackedGamesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { formatNumber } from "../roblox.js";
import type { Command } from "../client.js";

export const listgames: Command = {
  data: new SlashCommandBuilder()
    .setName("listgames")
    .setDescription("List all tracked Roblox games in this server"),

  async execute(interaction: ChatInputCommandInteraction) {
    if (!interaction.guildId) {
      await interaction.reply({ content: "This command can only be used in a server.", ephemeral: true });
      return;
    }

    const games = await db.query.trackedGamesTable.findMany({
      where: eq(trackedGamesTable.guildId, interaction.guildId),
    });

    if (games.length === 0) {
      await interaction.reply({
        content: "No games are being tracked yet. Use `/addgame` to add one.",
        ephemeral: true,
      });
      return;
    }

    const embed = new EmbedBuilder()
      .setColor(0x00d4ff)
      .setTitle("📡 Tracked Roblox Games")
      .setDescription(
        games
          .map(
            (g, i) =>
              `**${i + 1}. [${g.gameTitle}](https://www.roblox.com/games/${g.placeId})**\n` +
              `👤 ${g.ownerName} • 🟢 ${formatNumber(g.lastPlayerCount)} playing • <#${g.channelId}>`,
          )
          .join("\n\n"),
      )
      .setFooter({ text: `${games.length} game${games.length === 1 ? "" : "s"} tracked` })
      .setTimestamp();

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};

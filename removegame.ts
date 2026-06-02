import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  type ChatInputCommandInteraction,
  type AutocompleteInteraction,
} from "discord.js";
import { db } from "@workspace/db";
import { trackedGamesTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import type { Command } from "../client.js";

export const removegame: Command & {
  autocomplete?: (i: AutocompleteInteraction) => Promise<void>;
} = {
  data: new SlashCommandBuilder()
    .setName("removegame")
    .setDescription("Stop tracking a Roblox game")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((opt) =>
      opt
        .setName("game")
        .setDescription("Game to remove")
        .setRequired(true)
        .setAutocomplete(true),
    ),

  async autocomplete(interaction: AutocompleteInteraction) {
    if (!interaction.guildId) return;
    const games = await db.query.trackedGamesTable.findMany({
      where: eq(trackedGamesTable.guildId, interaction.guildId),
    });
    const focused = interaction.options.getFocused().toLowerCase();
    await interaction.respond(
      games
        .filter((g) => g.gameTitle.toLowerCase().includes(focused))
        .slice(0, 25)
        .map((g) => ({ name: g.gameTitle, value: String(g.id) })),
    );
  },

  async execute(interaction: ChatInputCommandInteraction) {
    if (!interaction.guildId) {
      await interaction.reply({ content: "This command can only be used in a server.", ephemeral: true });
      return;
    }

    const gameId = Number(interaction.options.getString("game", true));

    const game = await db.query.trackedGamesTable.findFirst({
      where: and(
        eq(trackedGamesTable.id, gameId),
        eq(trackedGamesTable.guildId, interaction.guildId),
      ),
    });

    if (!game) {
      await interaction.reply({ content: "❌ Game not found.", ephemeral: true });
      return;
    }

    await db
      .delete(trackedGamesTable)
      .where(eq(trackedGamesTable.id, gameId));

    await interaction.reply({
      content: `✅ Stopped tracking **${game.gameTitle}**.`,
      ephemeral: true,
    });
  },
};

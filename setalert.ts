import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  type ChatInputCommandInteraction,
  type AutocompleteInteraction,
  EmbedBuilder,
} from "discord.js";
import { db } from "@workspace/db";
import { trackedGamesTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import type { Command } from "../client.js";

export const setalert: Command & {
  autocomplete?: (i: AutocompleteInteraction) => Promise<void>;
} = {
  data: new SlashCommandBuilder()
    .setName("setalert")
    .setDescription("Ping a role when a game's player count crosses a threshold")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((opt) =>
      opt
        .setName("game")
        .setDescription("Game to set the alert for")
        .setRequired(true)
        .setAutocomplete(true),
    )
    .addIntegerOption((opt) =>
      opt
        .setName("threshold")
        .setDescription("Player count to trigger the alert at (e.g. 500)")
        .setMinValue(1)
        .setRequired(true),
    )
    .addRoleOption((opt) =>
      opt
        .setName("role")
        .setDescription("Role to ping when threshold is reached")
        .setRequired(true),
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

    const gameId    = Number(interaction.options.getString("game", true));
    const threshold = interaction.options.getInteger("threshold", true);
    const role      = interaction.options.getRole("role", true);

    const game = await db.query.trackedGamesTable.findFirst({
      where: and(
        eq(trackedGamesTable.id, gameId),
        eq(trackedGamesTable.guildId, interaction.guildId),
      ),
    });

    if (!game) {
      await interaction.reply({ content: "❌ Game not found. Use `/listgames` to see tracked games.", ephemeral: true });
      return;
    }

    await db
      .update(trackedGamesTable)
      .set({
        alertRoleId:     role.id,
        alertThreshold:  threshold,
        alertTriggered:  false,
      })
      .where(eq(trackedGamesTable.id, gameId));

    const embed = new EmbedBuilder()
      .setColor(0xf59e0b)
      .setTitle("🔔 Alert Set")
      .addFields(
        { name: "🎮 Game",      value: game.gameTitle,          inline: true },
        { name: "👥 Threshold", value: `**${threshold.toLocaleString()}** players`, inline: true },
        { name: "🔔 Role",      value: `<@&${role.id}>`,         inline: true },
      )
      .setDescription(`<@&${role.id}> will be pinged when **${game.gameTitle}** reaches **${threshold.toLocaleString()}** concurrent players.\n\nThe alert resets automatically once the player count drops below the threshold.`)
      .setFooter({ text: "PD/PDM" })
      .setTimestamp();

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};

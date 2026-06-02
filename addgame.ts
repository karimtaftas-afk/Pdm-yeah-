import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  type ChatInputCommandInteraction,
  TextChannel,
} from "discord.js";
import { db } from "@workspace/db";
import { trackedGamesTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import { parsePlaceId, getUniverseId, fetchGameInfo } from "../roblox.js";
import { buildGameEmbed } from "../game-embed.js";
import type { Command } from "../client.js";

export const addgame: Command = {
  data: new SlashCommandBuilder()
    .setName("addgame")
    .setDescription("Add a Roblox game to track")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((opt) =>
      opt
        .setName("url")
        .setDescription("Roblox game URL or Place ID")
        .setRequired(true),
    )
    .addChannelOption((opt) =>
      opt
        .setName("channel")
        .setDescription("Channel to send game updates to")
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true),
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    if (!interaction.guildId) {
      await interaction.reply({ content: "This command can only be used in a server.", ephemeral: true });
      return;
    }

    await interaction.deferReply({ ephemeral: true });

    const input = interaction.options.getString("url", true);
    const channel = interaction.options.getChannel("channel", true);

    const placeId = parsePlaceId(input);
    if (!placeId) {
      await interaction.editReply({ content: "❌ Invalid Roblox game URL. Use a link like `https://www.roblox.com/games/142823291`" });
      return;
    }

    const universeId = await getUniverseId(placeId);
    if (!universeId) {
      await interaction.editReply({ content: "❌ Could not find that game on Roblox. Check the URL and try again." });
      return;
    }

    const existing = await db.query.trackedGamesTable.findFirst({
      where: and(
        eq(trackedGamesTable.guildId, interaction.guildId),
        eq(trackedGamesTable.universeId, universeId),
      ),
    });

    if (existing) {
      await interaction.editReply({ content: `⚠️ That game is already being tracked in <#${existing.channelId}>` });
      return;
    }

    const info = await fetchGameInfo(universeId, placeId);
    if (!info) {
      await interaction.editReply({ content: "❌ Failed to fetch game info from Roblox. Try again shortly." });
      return;
    }

    await db.insert(trackedGamesTable).values({
      guildId: interaction.guildId,
      channelId: channel.id,
      universeId,
      placeId,
      gameTitle: info.name,
      ownerName: info.creatorName,
      ownerType: info.creatorType,
      thumbnailUrl: info.thumbnailUrl ?? null,
      lastPlayerCount: info.playing,
      active: true,
    });

    const embed = buildGameEmbed(info, { type: "new" });

    const logChannel = interaction.client.channels.cache.get(channel.id);
    if (logChannel instanceof TextChannel) {
      await logChannel.send({ embeds: [embed] });
    }

    await interaction.editReply({
      content: `✅ Now tracking **${info.name}** in <#${channel.id}>`,
    });
  },
};

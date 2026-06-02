import {
  SlashCommandBuilder,
  EmbedBuilder,
  type ChatInputCommandInteraction,
} from "discord.js";
import { buildGameEmbed, gameButtonsRow } from "../game-embed.js";
import { getOrCreateSettings } from "./editembed.js";
import { formatNumber } from "../roblox.js";
import type { RobloxGameInfo } from "../roblox.js";

const FAKE_GAME: RobloxGameInfo = {
  name:          "Sample Roblox Game",
  universeId:    "000000000",
  placeId:       "000000000",
  playing:       1234,
  visits:        9_876_543,
  favoritedCount:45_678,
  likeCount:     12_345,
  dislikeCount:  678,
  maxPlayers:    50,
  creatorId:     "1",
  creatorName:   "SampleDev",
  creatorType:   "User",
  description:   "This is a sample game description to preview how your embeds will look.",
  thumbnailUrl:  "https://tr.rbxcdn.com/53eb9b17fe1432968cf1a80627d0af8c/420/420/Image/Png",
  gameUrl:       "https://www.roblox.com/games/000000000",
};

export const preview = {
  data: new SlashCommandBuilder()
    .setName("preview")
    .setDescription("Preview what a notification embed looks like with your current settings")
    .addStringOption((opt) =>
      opt
        .setName("type")
        .setDescription("Which notification type to preview")
        .setRequired(true)
        .addChoices(
          { name: "🎮 Players — count went UP",   value: "players_up" },
          { name: "🎮 Players — count went DOWN", value: "players_down" },
          { name: "⭐ Favorites update",           value: "favorites" },
          { name: "👍 Likes update",               value: "likes" },
          { name: "📡 New game added",             value: "new" },
          { name: "🔔 Alert threshold reached",   value: "alert" },
        ),
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    const type    = interaction.options.getString("type", true);
    const guildId = interaction.guildId!;
    const settings = await getOrCreateSettings(guildId);

    let embed: EmbedBuilder;

    if (type === "players_up") {
      embed = buildGameEmbed(
        { ...FAKE_GAME, playing: 1234 },
        { type: "players", prevPlayerCount: 1100, settings },
      );
    } else if (type === "players_down") {
      embed = buildGameEmbed(
        { ...FAKE_GAME, playing: 987 },
        { type: "players", prevPlayerCount: 1234, settings },
      );
    } else if (type === "favorites") {
      embed = buildGameEmbed(
        FAKE_GAME,
        { type: "favorites", prevFavoriteCount: 45_600, settings },
      );
    } else if (type === "likes") {
      embed = buildGameEmbed(
        FAKE_GAME,
        { type: "likes", prevLikeCount: 12_300, settings },
      );
    } else if (type === "new") {
      embed = buildGameEmbed(FAKE_GAME, { type: "new", settings });
    } else {
      // alert preview
      const alertColor = parseInt(settings.alertColor.replace("#", ""), 16);
      embed = new EmbedBuilder()
        .setColor(isNaN(alertColor) ? 0xff6600 : alertColor)
        .setTitle(`🔔 Player Threshold Reached — ${FAKE_GAME.name}`)
        .setDescription(
          `**${FAKE_GAME.name}** just hit **${formatNumber(FAKE_GAME.playing)}** concurrent players, crossing your alert of **1,000**!`,
        )
        .addFields(
          { name: "🟢 Playing Now",  value: `**${formatNumber(FAKE_GAME.playing)}**`, inline: true },
          { name: "🏆 Total Visits", value: `**${formatNumber(FAKE_GAME.visits)}**`,  inline: true },
          { name: "🔗 Link",         value: `[Open in Roblox](${FAKE_GAME.gameUrl})`, inline: true },
        )
        .setFooter({ text: settings.footerText })
        .setTimestamp();

      if (FAKE_GAME.thumbnailUrl) embed.setThumbnail(FAKE_GAME.thumbnailUrl);
    }

    await interaction.reply({
      content: `-# 👁 Preview only — this is not a real notification`,
      embeds: [embed],
      components: [gameButtonsRow(FAKE_GAME)],
      ephemeral: true,
    });
  },
};

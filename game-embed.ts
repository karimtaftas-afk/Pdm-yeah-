import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import type { RobloxGameInfo } from "./roblox.js";
import { formatNumber } from "./roblox.js";
import type { EmbedSettings } from "@workspace/db";

export function gameButtonsRow(info: RobloxGameInfo): ActionRowBuilder<ButtonBuilder> {
  const creatorUrl = info.creatorType.toLowerCase() === "group"
    ? `https://www.roblox.com/groups/${info.creatorId}`
    : `https://www.roblox.com/users/${info.creatorId}/profile`;

  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setLabel("Play Game")
      .setEmoji("🎮")
      .setStyle(ButtonStyle.Link)
      .setURL(info.gameUrl),
    new ButtonBuilder()
      .setLabel("View Creator")
      .setEmoji("👤")
      .setStyle(ButtonStyle.Link)
      .setURL(creatorUrl),
  );
}

export type NotifyType = "new" | "players" | "favorites" | "likes" | "info";

const D = {
  playersUpColor:   0x00d4ff,
  playersDownColor: 0xff4444,
  playersEmoji:     "🎮",
  favoritesColor:   0xf59e0b,
  favoritesEmoji:   "⭐",
  likesColor:       0x22d3ee,
  likesEmoji:       "👍",
  newColor:         0x00ff88,
  newEmoji:         "📡",
  alertColor:       0xff6600,
  footerText:       "PD/PDM",
  emojiPlaying:     "🟢",
  emojiVisits:      "🏆",
  emojiCreator:     "👤",
  emojiMaxPlayers:  "👥",
  emojiDislikes:    "👎",
  emojiAlertTitle:  "🔔",
  emojiLink:        "🔗",
};

function hexToInt(hex: string, fallback: number): number {
  const n = parseInt(hex.replace("#", ""), 16);
  return isNaN(n) ? fallback : n;
}

function g(s: EmbedSettings | null | undefined, key: keyof typeof D): string {
  return (s?.[key as keyof EmbedSettings] as string | undefined) ?? (D[key] as string);
}

function comma(n: number): string {
  return n.toLocaleString("en-US");
}

function pct(newVal: number, prev: number): string {
  if (prev === 0) return "";
  const p = ((newVal - prev) / prev) * 100;
  const sign = p >= 0 ? "+" : "";
  return `${sign}${p.toFixed(1)}%`;
}

function likeRatio(likes: number, dislikes: number): string {
  const total = likes + dislikes;
  if (total === 0) return "N/A";
  return `${((likes / total) * 100).toFixed(1)}%`;
}

export function buildGameEmbed(
  info: RobloxGameInfo,
  opts: {
    type?: NotifyType;
    prevPlayerCount?: number;
    prevFavoriteCount?: number;
    prevLikeCount?: number;
    settings?: EmbedSettings | null;
  } = {},
): EmbedBuilder {
  const type = opts.type ?? "info";
  const s = opts.settings ?? null;

  const footerText     = s?.footerText       ?? D.footerText;
  const ePlay          = g(s, "emojiPlaying");
  const eVisits        = g(s, "emojiVisits");
  const eCreate        = g(s, "emojiCreator");
  const eMax           = g(s, "emojiMaxPlayers");
  const eDisl          = g(s, "emojiDislikes");
  const playersEmoji   = g(s, "playersEmoji");
  const favoritesEmoji = g(s, "favoritesEmoji");
  const likesEmoji     = g(s, "likesEmoji");
  const newEmoji       = g(s, "newEmoji");

  const playerDiff =
    opts.prevPlayerCount !== undefined ? info.playing - opts.prevPlayerCount : null;
  const favDiff =
    opts.prevFavoriteCount !== undefined ? info.favoritedCount - opts.prevFavoriteCount : null;
  const likeDiff =
    opts.prevLikeCount !== undefined ? info.likeCount - opts.prevLikeCount : null;

  const embed = new EmbedBuilder()
    .setFooter({ text: footerText })
    .setTimestamp();

  if (info.thumbnailUrl) {
    embed.setAuthor({ name: info.name, url: info.gameUrl, iconURL: info.thumbnailUrl });
  } else {
    embed.setAuthor({ name: info.name, url: info.gameUrl });
  }

  if (type === "players" && playerDiff !== null) {
    const up    = playerDiff >= 0;
    const color = up
      ? (s ? hexToInt(s.playersUpColor,   D.playersUpColor)   : D.playersUpColor)
      : (s ? hexToInt(s.playersDownColor, D.playersDownColor) : D.playersDownColor);
    const arrow  = up ? "▲" : "▼";
    const sign   = playerDiff > 0 ? "+" : "";
    const change = pct(info.playing, opts.prevPlayerCount!);
    const trend  = up ? "📈" : "📉";

    embed
      .setColor(color)
      .setTitle(`${trend} Player Count Update`)
      .setDescription(
        `**${sign}${comma(Math.abs(playerDiff))}** player${Math.abs(playerDiff) !== 1 ? "s" : ""}` +
        (change ? `  ·  ${arrow} ${change}` : ""),
      )
      .addFields(
        { name: `${ePlay} Now Playing`,      value: `**${comma(info.playing)}**`,       inline: true },
        { name: `${eVisits} All-time Visits`, value: `**${formatNumber(info.visits)}**`, inline: true },
        { name: `${eCreate} Creator`,         value: info.creatorName,                   inline: true },
      );
    return embed;
  }

  if (type === "favorites" && favDiff !== null && favDiff > 0) {
    embed
      .setColor(s ? hexToInt(s.favoritesColor, D.favoritesColor) : D.favoritesColor)
      .setTitle(`${favoritesEmoji} Favorites Update`)
      .setDescription(
        `**+${comma(favDiff)}** favorite${favDiff !== 1 ? "s" : ""} added  ·  ${comma(info.favoritedCount)} total`,
      )
      .addFields(
        { name: `${favoritesEmoji} Total Favorites`, value: `**${comma(info.favoritedCount)}**`, inline: true },
        { name: `${ePlay} Now Playing`,              value: `**${comma(info.playing)}**`,         inline: true },
        { name: `${eCreate} Creator`,                value: info.creatorName,                     inline: true },
      );
    return embed;
  }

  if (type === "likes" && likeDiff !== null && likeDiff > 0) {
    const ratio = likeRatio(info.likeCount, info.dislikeCount);
    embed
      .setColor(s ? hexToInt(s.likesColor, D.likesColor) : D.likesColor)
      .setTitle(`${likesEmoji} Likes Update`)
      .setDescription(
        `**+${comma(likeDiff)}** like${likeDiff !== 1 ? "s" : ""}  ·  ${ratio} positive rating`,
      )
      .addFields(
        { name: `${likesEmoji} Total Likes`, value: `**${comma(info.likeCount)}**`,    inline: true },
        { name: `${eDisl} Dislikes`,         value: `**${comma(info.dislikeCount)}**`, inline: true },
        { name: `📊 Rating`,                 value: `**${ratio}**`,                    inline: true },
        { name: `${ePlay} Now Playing`,      value: `**${comma(info.playing)}**`,      inline: true },
      );
    return embed;
  }

  if (type === "new") {
    if (info.thumbnailUrl) embed.setThumbnail(info.thumbnailUrl);
    embed
      .setColor(s ? hexToInt(s.newColor, D.newColor) : D.newColor)
      .setTitle(`${newEmoji} Now Tracking: ${info.name}`)
      .setURL(info.gameUrl)
      .addFields(
        { name: `${eCreate} Creator`,         value: `${info.creatorName} *(${info.creatorType})*`, inline: false },
        { name: `${ePlay} Now Playing`,        value: `**${comma(info.playing)}**`,                  inline: true },
        { name: `${eVisits} All-time Visits`,  value: `**${formatNumber(info.visits)}**`,            inline: true },
        { name: `${eMax} Max Players`,         value: `**${comma(info.maxPlayers)}**`,               inline: true },
        { name: `${favoritesEmoji} Favorites`, value: `**${formatNumber(info.favoritedCount)}**`,    inline: true },
        { name: `${likesEmoji} Likes`,         value: `**${formatNumber(info.likeCount)}**`,         inline: true },
        { name: `📊 Rating`,                   value: `**${likeRatio(info.likeCount, info.dislikeCount)}**`, inline: true },
      );
    if (info.description) {
      embed.setDescription(`> ${info.description.replace(/\n/g, "\n> ")}`);
    }
    return embed;
  }

  // info / fallback
  embed
    .setColor(s ? hexToInt(s.playersUpColor, D.playersUpColor) : D.playersUpColor)
    .setTitle(info.name)
    .setURL(info.gameUrl)
    .addFields(
      { name: `${eCreate} Creator`,         value: `${info.creatorName} *(${info.creatorType})*`, inline: false },
      { name: `${ePlay} Now Playing`,        value: `**${comma(info.playing)}**`,                  inline: true },
      { name: `${eVisits} All-time Visits`,  value: `**${formatNumber(info.visits)}**`,            inline: true },
      { name: `${eMax} Max Players`,         value: `**${comma(info.maxPlayers)}**`,               inline: true },
      { name: `${favoritesEmoji} Favorites`, value: `**${formatNumber(info.favoritedCount)}**`,    inline: true },
      { name: `${likesEmoji} Likes`,         value: `**${formatNumber(info.likeCount)}**`,         inline: true },
      { name: `📊 Rating`,                   value: `**${likeRatio(info.likeCount, info.dislikeCount)}**`, inline: true },
    );
  if (info.description) {
    embed.setDescription(`> ${info.description.replace(/\n/g, "\n> ")}`);
  }
  return embed;
}

export function buildAlertEmbed(
  info: RobloxGameInfo,
  threshold: number,
  settings: EmbedSettings,
): EmbedBuilder {
  const alertColor  = hexToInt(settings.alertColor, D.alertColor);
  const footerText  = settings.footerText;
  const eAlertTitle = g(settings, "emojiAlertTitle");
  const ePlay       = g(settings, "emojiPlaying");
  const eVisits     = g(settings, "emojiVisits");
  const eLink       = g(settings, "emojiLink");
  const above       = info.playing - threshold;

  const embed = new EmbedBuilder()
    .setColor(alertColor)
    .setTitle(`${eAlertTitle} Player Threshold Reached`)
    .setDescription(
      `**${comma(info.playing)} players** online right now — ` +
      `**${comma(above)} above** your alert threshold of **${comma(threshold)}**`,
    )
    .addFields(
      { name: `${ePlay} Now Playing`,      value: `**${comma(info.playing)}**`,       inline: true },
      { name: `${eVisits} All-time Visits`, value: `**${formatNumber(info.visits)}**`, inline: true },
      { name: `${eLink} Open Game`,        value: `[Play on Roblox](${info.gameUrl})`, inline: true },
    )
    .setFooter({ text: footerText })
    .setTimestamp();

  if (info.thumbnailUrl) {
    embed.setAuthor({ name: info.name, url: info.gameUrl, iconURL: info.thumbnailUrl });
    embed.setThumbnail(info.thumbnailUrl);
  } else {
    embed.setAuthor({ name: info.name, url: info.gameUrl });
  }

  return embed;
}

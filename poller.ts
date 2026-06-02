import { TextChannel } from "discord.js";
import { db } from "@workspace/db";
import { trackedGamesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import client from "./client.js";
import { fetchGameInfo } from "./roblox.js";
import { buildGameEmbed, buildAlertEmbed, gameButtonsRow } from "./game-embed.js";
import { getOrCreateSettings } from "./commands/editembed.js";
import { logger } from "../lib/logger.js";

const POLL_INTERVAL_MS = 60_000;

async function pollGames() {
  const games = await db.query.trackedGamesTable.findMany({
    where: eq(trackedGamesTable.active, true),
  });

  for (const game of games) {
    try {
      const info = await fetchGameInfo(game.universeId, game.placeId);
      if (!info) continue;

      const prevPlayers   = game.lastPlayerCount;
      const prevFavorites = game.lastFavoriteCount;
      const prevLikes     = game.lastLikeCount;

      const newPlayers   = info.playing;
      const newFavorites = info.favoritedCount;
      const newLikes     = info.likeCount;

      const threshold    = game.alertThreshold;
      const alertRoleId  = game.alertRoleId;
      const wasTriggered = game.alertTriggered;
      const crossedUp    = threshold !== null && !wasTriggered && newPlayers >= threshold;
      const crossedDown  = threshold !== null && wasTriggered  && newPlayers < threshold;

      await db
        .update(trackedGamesTable)
        .set({
          lastPlayerCount:   newPlayers,
          lastFavoriteCount: newFavorites,
          lastLikeCount:     newLikes,
          gameTitle:         info.name,
          ownerName:         info.creatorName,
          thumbnailUrl:      info.thumbnailUrl ?? game.thumbnailUrl,
          ...(crossedUp   ? { alertTriggered: true  } : {}),
          ...(crossedDown ? { alertTriggered: false } : {}),
        })
        .where(eq(trackedGamesTable.id, game.id));

      const channel = client.channels.cache.get(game.channelId);
      if (!(channel instanceof TextChannel)) continue;

      const settings = await getOrCreateSettings(game.guildId);

      const btns = gameButtonsRow(info);

      if (newPlayers !== prevPlayers) {
        const embed = buildGameEmbed(info, { type: "players", prevPlayerCount: prevPlayers, settings });
        await channel.send({ embeds: [embed], components: [btns] });
      }

      if (newFavorites > prevFavorites) {
        const embed = buildGameEmbed(info, { type: "favorites", prevFavoriteCount: prevFavorites, settings });
        await channel.send({ embeds: [embed], components: [btns] });
      }

      if (newLikes > prevLikes) {
        const embed = buildGameEmbed(info, { type: "likes", prevLikeCount: prevLikes, settings });
        await channel.send({ embeds: [embed], components: [btns] });
      }

      if (crossedUp && alertRoleId && threshold !== null) {
        const alertEmbed = buildAlertEmbed(info, threshold, settings);
        await channel.send({ content: `<@&${alertRoleId}>`, embeds: [alertEmbed], components: [btns] });
      }
    } catch (err) {
      logger.warn({ err, gameId: game.id }, "Error polling game");
    }
  }
}

export function startPoller() {
  setInterval(() => {
    pollGames().catch((err) => logger.error({ err }, "Poller error"));
  }, POLL_INTERVAL_MS);

  logger.info({ intervalMs: POLL_INTERVAL_MS }, "Game poller started");
}

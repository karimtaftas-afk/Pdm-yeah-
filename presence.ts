import { ActivityType } from "discord.js";
import client from "./client.js";
import { logger } from "../lib/logger.js";

export function startPresenceRotation() {
  client.user?.setPresence({
    status: "online",
    activities: [
      {
        type: ActivityType.Streaming,
        name: "PD/PDM",
        url: "https://www.twitch.tv/pdm",
      },
    ],
  });

  logger.info("Presence set to streaming PDM");
}

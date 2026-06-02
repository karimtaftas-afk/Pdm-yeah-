import { SlashCommandBuilder, PermissionFlagsBits, type ChatInputCommandInteraction } from "discord.js";
import { logger } from "../../lib/logger.js";

export const restartbot = {
  data: new SlashCommandBuilder()
    .setName("restartbot")
    .setDescription("Restart the PD/PDM bot to apply the latest updates")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction: ChatInputCommandInteraction) {
    await interaction.reply({
      content: "🔄 Restarting **PD/PDM**… I'll be back online in a few seconds.",
      ephemeral: true,
    });

    logger.info({ user: interaction.user.tag }, "Bot restart requested via /restartbot");

    setTimeout(() => process.exit(0), 2_000);
  },
};

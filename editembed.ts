import {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  type ChatInputCommandInteraction,
  type ButtonInteraction,
  type ModalSubmitInteraction,
} from "discord.js";
import { db } from "@workspace/db";
import { embedSettingsTable, type EmbedSettings } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "../../lib/logger.js";

export const editembed = {
  data: new SlashCommandBuilder()
    .setName("editembed")
    .setDescription("Customise the look of PD/PDM notification embeds for this server"),

  async execute(interaction: ChatInputCommandInteraction) {
    const settings = await getOrCreateSettings(interaction.guildId!);
    await interaction.reply({
      embeds: [buildSettingsEmbed(settings)],
      components: buildSettingsRows(),
      ephemeral: true,
    });
  },
};

export async function getOrCreateSettings(guildId: string): Promise<EmbedSettings> {
  const existing = await db.query.embedSettingsTable.findFirst({
    where: eq(embedSettingsTable.guildId, guildId),
  });
  if (existing) return existing;

  const [created] = await db
    .insert(embedSettingsTable)
    .values({ guildId })
    .returning();
  return created!;
}

function buildSettingsEmbed(s: EmbedSettings): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle("🎨 Embed Settings")
    .setDescription(
      "Click a button to edit that section. Supports regular emojis **and** external server emojis — paste them as `<:name:id>`.\nChanges apply to all future notifications.",
    )
    .addFields(
      {
        name: `${s.playersEmoji} Players`,
        value: `Up color: \`${s.playersUpColor}\` • Down color: \`${s.playersDownColor}\` • Title emoji: ${s.playersEmoji}`,
      },
      {
        name: `${s.favoritesEmoji} Favorites`,
        value: `Color: \`${s.favoritesColor}\` • Title emoji: ${s.favoritesEmoji}`,
      },
      {
        name: `${s.likesEmoji} Likes`,
        value: `Color: \`${s.likesColor}\` • Title emoji: ${s.likesEmoji}`,
      },
      {
        name: `${s.newEmoji} New Game`,
        value: `Color: \`${s.newColor}\` • Title emoji: ${s.newEmoji}`,
      },
      {
        name: "🔔 Alert",
        value: `Color: \`${s.alertColor}\``,
      },
      {
        name: "📊 Stats Field Emojis",
        value: [
          `${s.emojiPlaying} Playing Now`,
          `${s.emojiVisits} Total Visits`,
          `${s.emojiCreator} Creator`,
          `${s.emojiMaxPlayers} Max Players`,
          `${s.emojiDislikes} Dislikes`,
        ].join("  •  "),
      },
      {
        name: "🏷️ Alert & Link Emojis",
        value: `${s.emojiAlertTitle} Alert Title  •  ${s.emojiLink} Link`,
      },
      {
        name: "📝 Footer",
        value: `\`${s.footerText}\``,
      },
    )
    .setFooter({ text: "PD/PDM" })
    .setTimestamp();
}

function buildSettingsRows(): ActionRowBuilder<ButtonBuilder>[] {
  const row1 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId("editembed_btn_players").setLabel("Players").setEmoji("🎮").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("editembed_btn_favorites").setLabel("Favorites").setEmoji("⭐").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("editembed_btn_likes").setLabel("Likes").setEmoji("👍").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("editembed_btn_new").setLabel("New Game").setEmoji("📡").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("editembed_btn_alert").setLabel("Alert").setEmoji("🔔").setStyle(ButtonStyle.Danger),
  );
  const row2 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId("editembed_btn_stats").setLabel("Stats Emojis").setEmoji("📊").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("editembed_btn_alertlink").setLabel("Alert & Link Emojis").setEmoji("🏷️").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("editembed_btn_footer").setLabel("Footer Text").setEmoji("📝").setStyle(ButtonStyle.Secondary),
  );
  return [row1, row2];
}

export async function handleEmbedButton(interaction: ButtonInteraction) {
  const id = interaction.customId;

  if (id === "editembed_btn_players") {
    const s = await getOrCreateSettings(interaction.guildId!);
    await interaction.showModal(
      makeModal("editembed_modal_players", "Edit Players Embed", [
        makeInput("up_color",   "Color when players go UP (hex #rrggbb)",   s.playersUpColor,   7),
        makeInput("down_color", "Color when players go DOWN (hex #rrggbb)", s.playersDownColor, 7),
        makeInput("emoji",      "Title emoji (or paste <:name:id>)",        s.playersEmoji,     56),
      ]),
    );
    return;
  }

  if (id === "editembed_btn_favorites") {
    const s = await getOrCreateSettings(interaction.guildId!);
    await interaction.showModal(
      makeModal("editembed_modal_favorites", "Edit Favorites Embed", [
        makeInput("color", "Color (hex #rrggbb)",              s.favoritesColor, 7),
        makeInput("emoji", "Title emoji (or paste <:name:id>)", s.favoritesEmoji, 56),
      ]),
    );
    return;
  }

  if (id === "editembed_btn_likes") {
    const s = await getOrCreateSettings(interaction.guildId!);
    await interaction.showModal(
      makeModal("editembed_modal_likes", "Edit Likes Embed", [
        makeInput("color", "Color (hex #rrggbb)",               s.likesColor, 7),
        makeInput("emoji", "Title emoji (or paste <:name:id>)", s.likesEmoji, 56),
      ]),
    );
    return;
  }

  if (id === "editembed_btn_new") {
    const s = await getOrCreateSettings(interaction.guildId!);
    await interaction.showModal(
      makeModal("editembed_modal_new", "Edit New Game Embed", [
        makeInput("color", "Color (hex #rrggbb)",               s.newColor, 7),
        makeInput("emoji", "Title emoji (or paste <:name:id>)", s.newEmoji, 56),
      ]),
    );
    return;
  }

  if (id === "editembed_btn_alert") {
    const s = await getOrCreateSettings(interaction.guildId!);
    await interaction.showModal(
      makeModal("editembed_modal_alert", "Edit Alert Embed Color", [
        makeInput("color", "Color (hex #rrggbb)", s.alertColor, 7),
      ]),
    );
    return;
  }

  if (id === "editembed_btn_stats") {
    const s = await getOrCreateSettings(interaction.guildId!);
    await interaction.showModal(
      makeModal("editembed_modal_stats", "Edit Stats Field Emojis", [
        makeInput("playing",     "🟢 Playing Now emoji (or <:name:id>)",   s.emojiPlaying,    56),
        makeInput("visits",      "🏆 Total Visits emoji (or <:name:id>)",  s.emojiVisits,     56),
        makeInput("creator",     "👤 Creator emoji (or <:name:id>)",       s.emojiCreator,    56),
        makeInput("max_players", "👥 Max Players emoji (or <:name:id>)",   s.emojiMaxPlayers, 56),
        makeInput("dislikes",    "👎 Dislikes emoji (or <:name:id>)",      s.emojiDislikes,   56),
      ]),
    );
    return;
  }

  if (id === "editembed_btn_alertlink") {
    const s = await getOrCreateSettings(interaction.guildId!);
    await interaction.showModal(
      makeModal("editembed_modal_alertlink", "Edit Alert & Link Emojis", [
        makeInput("alert_title", "🔔 Alert title emoji (or <:name:id>)", s.emojiAlertTitle, 56),
        makeInput("link",        "🔗 Link field emoji (or <:name:id>)",  s.emojiLink,       56),
      ]),
    );
    return;
  }

  if (id === "editembed_btn_footer") {
    const s = await getOrCreateSettings(interaction.guildId!);
    await interaction.showModal(
      makeModal("editembed_modal_footer", "Edit Footer Text", [
        makeInput("footer_text", "Footer text shown on all embeds", s.footerText, 100),
      ]),
    );
    return;
  }
}

export async function handleEmbedModal(interaction: ModalSubmitInteraction) {
  const guildId = interaction.guildId!;
  const id = interaction.customId;

  try {
    if (id === "editembed_modal_players") {
      const upColor   = interaction.fields.getTextInputValue("up_color").trim();
      const downColor = interaction.fields.getTextInputValue("down_color").trim();
      const emoji     = interaction.fields.getTextInputValue("emoji").trim();
      if (!isValidHex(upColor) || !isValidHex(downColor)) {
        await interaction.reply({ content: "❌ Invalid hex color. Use format `#rrggbb` e.g. `#00d4ff`.", ephemeral: true });
        return;
      }
      await upsertSettings(guildId, { playersUpColor: upColor, playersDownColor: downColor, playersEmoji: emoji });
    }

    else if (id === "editembed_modal_favorites") {
      const color = interaction.fields.getTextInputValue("color").trim();
      const emoji = interaction.fields.getTextInputValue("emoji").trim();
      if (!isValidHex(color)) {
        await interaction.reply({ content: "❌ Invalid hex color. Use format `#rrggbb`.", ephemeral: true });
        return;
      }
      await upsertSettings(guildId, { favoritesColor: color, favoritesEmoji: emoji });
    }

    else if (id === "editembed_modal_likes") {
      const color = interaction.fields.getTextInputValue("color").trim();
      const emoji = interaction.fields.getTextInputValue("emoji").trim();
      if (!isValidHex(color)) {
        await interaction.reply({ content: "❌ Invalid hex color. Use format `#rrggbb`.", ephemeral: true });
        return;
      }
      await upsertSettings(guildId, { likesColor: color, likesEmoji: emoji });
    }

    else if (id === "editembed_modal_new") {
      const color = interaction.fields.getTextInputValue("color").trim();
      const emoji = interaction.fields.getTextInputValue("emoji").trim();
      if (!isValidHex(color)) {
        await interaction.reply({ content: "❌ Invalid hex color. Use format `#rrggbb`.", ephemeral: true });
        return;
      }
      await upsertSettings(guildId, { newColor: color, newEmoji: emoji });
    }

    else if (id === "editembed_modal_alert") {
      const color = interaction.fields.getTextInputValue("color").trim();
      if (!isValidHex(color)) {
        await interaction.reply({ content: "❌ Invalid hex color. Use format `#rrggbb`.", ephemeral: true });
        return;
      }
      await upsertSettings(guildId, { alertColor: color });
    }

    else if (id === "editembed_modal_stats") {
      await upsertSettings(guildId, {
        emojiPlaying:    interaction.fields.getTextInputValue("playing").trim(),
        emojiVisits:     interaction.fields.getTextInputValue("visits").trim(),
        emojiCreator:    interaction.fields.getTextInputValue("creator").trim(),
        emojiMaxPlayers: interaction.fields.getTextInputValue("max_players").trim(),
        emojiDislikes:   interaction.fields.getTextInputValue("dislikes").trim(),
      });
    }

    else if (id === "editembed_modal_alertlink") {
      await upsertSettings(guildId, {
        emojiAlertTitle: interaction.fields.getTextInputValue("alert_title").trim(),
        emojiLink:       interaction.fields.getTextInputValue("link").trim(),
      });
    }

    else if (id === "editembed_modal_footer") {
      const footerText = interaction.fields.getTextInputValue("footer_text").trim();
      await upsertSettings(guildId, { footerText });
    }

    else {
      return;
    }

    const updated = await getOrCreateSettings(guildId);
    await interaction.reply({
      content: "✅ Embed settings updated!",
      embeds: [buildSettingsEmbed(updated)],
      components: buildSettingsRows(),
      ephemeral: true,
    });
  } catch (err) {
    logger.error({ err }, "Failed to save embed settings");
    await interaction.reply({ content: "❌ Failed to save settings.", ephemeral: true });
  }
}

async function upsertSettings(guildId: string, patch: Partial<EmbedSettings>) {
  const exists = await db.query.embedSettingsTable.findFirst({
    where: eq(embedSettingsTable.guildId, guildId),
  });
  if (exists) {
    await db
      .update(embedSettingsTable)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(embedSettingsTable.guildId, guildId));
  } else {
    await db.insert(embedSettingsTable).values({ guildId, ...patch });
  }
}

function makeModal(
  customId: string,
  title: string,
  inputs: TextInputBuilder[],
): ModalBuilder {
  const modal = new ModalBuilder().setCustomId(customId).setTitle(title);
  modal.addComponents(
    ...inputs.map((inp) => new ActionRowBuilder<TextInputBuilder>().addComponents(inp)),
  );
  return modal;
}

function makeInput(
  customId: string,
  label: string,
  value: string,
  maxLength: number,
): TextInputBuilder {
  return new TextInputBuilder()
    .setCustomId(customId)
    .setLabel(label)
    .setStyle(TextInputStyle.Short)
    .setValue(value)
    .setRequired(true)
    .setMaxLength(maxLength);
}

function isValidHex(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}

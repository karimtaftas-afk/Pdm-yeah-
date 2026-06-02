# PD/PDM — Roblox Game Tracker Discord Bot

A Discord bot that tracks Roblox games — monitors player counts, favorites, and likes, sends rich notifications when those change, and pings a role when a player count threshold is crossed.

## Features

- Track multiple Roblox games per server
- Notifications for player count changes (up & down), new favorites, new likes
- Role alert when player count crosses a threshold
- Fully customizable embed colors, emojis (including external server emojis), and footer
- `/preview` command to see how embeds look before a real notification fires
- 🎮 Play Game + 👤 View Creator buttons on every notification
- `/restartbot` for admins to apply updates live

## Commands

| Command | Description |
|---|---|
| `/addgame` | Start tracking a Roblox game in a channel |
| `/removegame` | Stop tracking a game |
| `/listgames` | List all tracked games in this server |
| `/gameinfo` | Show live stats for a tracked game |
| `/setalert` | Ping a role when player count crosses a threshold |
| `/editembed` | Customise colors, emojis, and footer for all notifications |
| `/preview` | Preview any notification type with your current settings |
| `/restartbot` | Restart the bot (Admin only) |

---

## Self-Hosting on a VPS / Railway / Fly.io

### Prerequisites

- **Node.js 24+**
- **pnpm 9+** — `npm install -g pnpm`
- **PostgreSQL** database

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git
cd YOUR_REPO
pnpm install
```

### 2. Create a Discord Application

1. Go to [discord.com/developers/applications](https://discord.com/developers/applications)
2. **New Application** → name it `PD/PDM`
3. Go to **Bot** tab → **Add Bot**
4. Under **Privileged Gateway Intents**, enable:
   - Server Members Intent
   - Message Content Intent
5. Copy the **Bot Token** — this is your `DISCORD_BOT_TOKEN`
6. Go to **OAuth2 → General** and copy the **Client ID** — this is your `DISCORD_CLIENT_ID`
7. Invite the bot to your server using OAuth2 URL with scopes: `bot` + `applications.commands`, permissions: `Send Messages`, `Embed Links`, `Read Message History`

### 3. Set up environment variables

Create a `.env` file in the project root:

```env
DISCORD_BOT_TOKEN=your_bot_token_here
DISCORD_CLIENT_ID=your_client_id_here
DATABASE_URL=postgresql://user:password@host:5432/dbname
SESSION_SECRET=any_random_string_32_chars
WEBHOOK_SECRET=any_random_string_32_chars
```

### 4. Push the database schema

```bash
pnpm --filter @workspace/db run push
```

### 5. Build and run

```bash
pnpm --filter @workspace/api-server run build
pnpm --filter @workspace/api-server run start
```

Or in dev mode (auto-rebuilds):

```bash
pnpm --filter @workspace/api-server run dev
```

### 6. Keep it running 24/7

Use **PM2**:

```bash
npm install -g pm2
pm2 start "pnpm --filter @workspace/api-server run start" --name pdm-bot
pm2 save
pm2 startup
```

Or use **Railway**, **Fly.io**, or **Render** — set the start command to:
```
pnpm --filter @workspace/api-server run dev
```
and add the environment variables in their dashboard.

---

## Environment Variables Reference

| Variable | Required | Description |
|---|---|---|
| `DISCORD_BOT_TOKEN` | ✅ | Bot token from Discord Developer Portal |
| `DISCORD_CLIENT_ID` | ✅ | Application client ID from Discord Developer Portal |
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `SESSION_SECRET` | ✅ | Random secret string for sessions |
| `WEBHOOK_SECRET` | ✅ | Random secret string for webhooks |

---

## Project Structure

```
artifacts/
  api-server/          # The bot + Express server
    src/
      bot/
        commands/      # All slash commands
        client.ts      # Discord client setup
        game-embed.ts  # Embed builders
        poller.ts      # 60s game polling loop
        presence.ts    # Bot status
        roblox.ts      # Roblox API calls
lib/
  db/                  # Drizzle ORM + PostgreSQL schema
```

## Stack

- **Runtime**: Node.js 24, TypeScript
- **Discord**: discord.js v14
- **Database**: PostgreSQL + Drizzle ORM
- **Build**: esbuild
- **Package manager**: pnpm workspaces

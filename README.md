# Telegram Link Fixer Bot

A simple Telegram bot that automatically replaces `x.com` and `reddit.com` links with better shareable alternatives using [fixupx](https://fixupx.com/) and [vxreddit](https://vxreddit.com/).

## How it works

When a user sends or edits a message containing an `x.com` or `reddit.com` link, the bot replies with the improved version:

- `x.com/...` → `fixupx.com/...`
- `reddit.com/...` → `vxreddit.com/...`

## Prerequisites

- Node.js (v18+ recommended)
- A Telegram bot token

## Getting a Telegram Bot Token

1. Open Telegram and search for **@BotFather**
2. Send `/newbot`
3. Follow the prompts — give your bot a name and a username
4. Copy the token BotFather gives you (looks like `123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ`)

## Setup

1. Install dependencies:

```bash
   npm install
   ```

2. Create a `.env` file in the project root with the bot token:

```
   TELEGRAM_BOT_TOKEN=your_token_here
   ```

## Running

```bash
npm start
```

The bot will start polling for messages. You should see `Bot is running…` in the console.

## Usage

1. Open Telegram and find your bot by its username
2. Send it any message containing an `x.com` or `reddit.com` link
3. The bot will reply with the fixed link prefixed by a random insult

*tip!*: Add your bot to a group to make it available to everyone

## Parquimetro

A parking-meter style timer. Each user configures a fare rate and can start/stop their own timer:

1. `/parquimetro` — configure the fare. The bot asks for the cost (a number) and the time unit (`minutes` or `hours`).
2. `/parquimetro empezar` — start the timer.
3. `/parquimetro detener` — stop the timer and get the fare: `costo × elapsed time`, exact proportional (e.g. `$10/hour` for 1h30m → `$15.00`).

Configuration is per user, so each member of a group can run their own parquimetro. Use `/parquimetro cancelar` to abort the interactive configuration.

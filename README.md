# Telegram Link Fixer Bot

A simple Telegram bot that automatically replaces `x.com` and `reddit.com` links with better shareable alternatives using [fixupx](https://fixupx.com/) and [vxreddit](https://vxreddit.com/).

## How it works

When a user sends or edits a message containing an `x.com` or `reddit.com` link, the bot fixes it:

- `x.com/...` → `fixupx.com/...`
- `reddit.com/...` → `vxreddit.com/...`

The fixed link is prefixed by a random insult. Where it goes depends on where the message was sent:

- **Personal chat (DM):** the bot posts the insult + fixed link to the diffusion channel (`DIFFUSION_CHANNEL_ID`) and replies in the DM confirming the link was sent.
- **Groups:** the bot replies in the group with the insult + fixed link, replying to the original message.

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

2. Create a `.env` file in the project root with the bot token and the diffusion channel ID:

```
   TELEGRAM_BOT_TOKEN=your_token_here
   DIFFUSION_CHANNEL_ID=-1001234567890
   ```

To get the channel ID:
1. Create your diffusion channel and add the bot as an administrator.
2. Get the channel ID using [@userinfobot](https://t.me/userinfobot) (it shows as `-100...`) or via the Telegram API.

## Running

```bash
npm start
```

The bot will start polling for messages. You should see `Bot is running…` in the console.

## Usage

1. Open Telegram and find your bot by its username
2. Send it any message containing an `x.com` or `reddit.com` link
3. The bot will post the fixed link (prefixed by a random insult) to the diffusion channel and reply in the DM confirming it

If you add the bot to a group, it keeps replying in the group as well.

## Parquimetro

A parking-meter style timer. Each user configures a fare rate and can start/stop their own timer:

1. `/parquimetro` — configure the fare. The bot asks for the cost (a number) and the time unit (`minutes` or `hours`).
2. `/parquimetro empezar` — start the timer.
3. `/parquimetro detener` — stop the timer and get the fare: `costo × elapsed time`, exact proportional (e.g. `$10/hour` for 1h30m → `$15.00`).

Configuration is per user, so each member of a group can run their own parquimetro. Use `/parquimetro cancelar` to abort the interactive configuration.

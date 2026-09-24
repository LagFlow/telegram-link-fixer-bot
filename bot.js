require("dotenv").config();
const getRandomInsult = require("./insult");
const setupParquimetro = require("./parquimetro");

const TelegramBot = require("node-telegram-bot-api");
const INSTAGRAM_API_URL =
  process.env.INSTAGRAM_API_URL || "http://localhost:8085/api/v1/post";
const DIFFUSION_CHANNEL_ID = process.env.DIFFUSION_CHANNEL_ID;

async function improveLinks(text) {
  if (!text) return null;

  let result = text;
  let improved = false;

  // Check x.com link
  if (result.match(/^https:\/\/(www.)?x.com\//)) {
    result = result.replace(/https:\/\/(www.)?x.com\//, "https://fixupx.com/");
    improved = true;
  }
  // Check reddit.com link
  if (result.match(/^https:\/\/(www.)?reddit.com\//)) {
    result = result.replace(
      /https:\/\/(www.)?reddit.com\//,
      "https://vxreddit.com/",
    );
    improved = true;
  }

  // Check instagram.com link anywhere in text
  const instaMatch = result.match(
    /https?:\/\/(?:www\.)?instagram\.com\/(?:p|reel|reels|tv)\/[A-Za-z0-9_\-]+\/?/i,
  );
  if (instaMatch) {
    const instagramUrl = instaMatch[0];
    try {
      const response = await fetch(INSTAGRAM_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ url: instagramUrl }),
      });

      if (response.ok) {
        const payload = await response.json();
        if (payload && payload.status === "success" && payload.data) {
          const { videos, images } = payload.data;
          let mediaUrl = null;

          if (videos && videos.length > 0) {
            const video = videos[0];
            mediaUrl = video.contentUrl;
          } else if (images && images.length > 0) {
            const image = images[0];
            mediaUrl = image.url;
          }

          if (mediaUrl) {
            result = result.replace(instagramUrl, mediaUrl);
            improved = true;
          }
        }
      } else {
        console.error(
          `Instagram API returned non-OK status: ${response.status}`,
        );
      }
    } catch (err) {
      console.error("Failed to fetch Instagram media:", err.message);
    }
  }

  return improved ? result : null;
}

if (require.main === module) {
  const TOKEN = process.env.TELEGRAM_BOT_TOKEN;

  if (!TOKEN) {
    console.error("Error: TELEGRAM_BOT_TOKEN environment variable is not set.");
    process.exit(1);
  }

  if (!DIFFUSION_CHANNEL_ID) {
    console.error(
      "Error: DIFFUSION_CHANNEL_ID environment variable is not set. Add the channel ID (e.g. -1001234567890) to .env",
    );
    process.exit(1);
  }

  const bot = new TelegramBot(TOKEN, { polling: true });

  setupParquimetro(bot);

  // Listen to every text message (including those forwarded / edited)
  bot.on("message", async (msg) => {
    const improved = await improveLinks(msg.text);

    if (!improved) return;

    await sendImprovedLink(bot, msg, improved);
  });

  // Also handle edited messages
  bot.on("edited_message", async (msg) => {
    const improved = await improveLinks(msg.text);
    if (!improved) return;

    await sendImprovedLink(bot, msg, improved);
  });

  console.log("Bot is running…");
}

async function sendImprovedLink(bot, msg, improved) {
  const isPrivate = msg.chat.type === "private";

  try {
    if (isPrivate) {
      await bot.sendMessage(
        DIFFUSION_CHANNEL_ID,
        `${getRandomInsult()} ${improved}`,
        {
          // Disable link preview for the channel post to keep it clean
          disable_web_page_preview: false,
          disable_notification: true,
        },
      );

      await bot.sendMessage(
        msg.chat.id,
        `Link arreglado y listo:\n${improved}`,
        {
          // Reply to the original message so context is clear
          reply_to_message_id: msg.message_id,
          disable_web_page_preview: false,
        },
      );
      return;
    }

    await bot.sendMessage(msg.chat.id, `${getRandomInsult()} ${improved}`, {
      // Reply to the original message so context is clear
      reply_to_message_id: msg.message_id,
      // Disable link preview for the bot reply to keep chat clean
      disable_web_page_preview: false,
      disable_notification: true,
    });
  } catch (err) {
    console.error("Failed to send message:", err.message);
  }
}

module.exports = { improveLinks };

console.log("Bot is running…");

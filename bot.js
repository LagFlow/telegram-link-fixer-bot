require("dotenv").config();
const getRandomInsult = require("./insult");

const TelegramBot = require("node-telegram-bot-api");
const TOKEN = process.env.TELEGRAM_BOT_TOKEN;

if (!TOKEN) {
  console.error("Error: TELEGRAM_BOT_TOKEN environment variable is not set.");
  process.exit(1);
}

const bot = new TelegramBot(TOKEN, { polling: true });

function improveLinks(text) {
  if (!text) return null;

  let result = text;
  // Check x.com link
  if (result.match(/^https:\/\/(www.)?x.com\//)) {
    result = result.replace(/https:\/\/(www.)?x.com\//, "https://fixupx.com/");
  }
  // Check reddit.com link
  if (result.match(/^https:\/\/(www.)?reddit.com\//)) {
    result = result.replace(
      /https:\/\/(www.)?reddit.com\//,
      "https://vxreddit.com/",
    );
  }

  return result !== text ? result : null;
}

// Listen to every text message (including those forwarded / edited)
bot.on("message", async (msg) => {
  const improved = improveLinks(msg.text);

  if (!improved) return;

  const chatId = msg.chat.id;

  try {
    await bot.sendMessage(chatId, `${getRandomInsult()} ${improved}`, {
      // Reply to the original message so context is clear
      reply_to_message_id: msg.message_id,
      // Disable link preview for the bot reply to keep chat clean
      disable_web_page_preview: false,
      disable_notification: true,
    });
  } catch (err) {
    console.error("Failed to send message:", err.message);
  }
});

// Also handle edited messages
bot.on("edited_message", async (msg) => {
  const improved = improveLinks(msg.text);
  if (!improved) return;

  const chatId = msg.chat.id;

  try {
    await bot.sendMessage(chatId, `${getRandomInsult()} ${improved}`, {
      reply_to_message_id: msg.message_id,
      disable_web_page_preview: false,
      disable_notification: true,
    });
  } catch (err) {
    console.error("Failed to send message:", err.message);
  }
});

console.log("Bot is running…");

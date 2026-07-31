const VALID_TIME_UNITS = ["minutos", "horas"];

const sessions = new Map();

const HELP_TEXT = [
  "Uso del parquimetro:",
  "/parquimetro — configurar costo y tiempo",
  "/parquimetro empezar — arrancar el timer",
  "/parquimetro detener — calcular la tarifa",
  "/parquimetro cancelar — abortar la configuración",
].join("\n");

function getKey(chatId, userId) {
  return `${chatId}:${userId}`;
}

function getSession(chatId, userId) {
  const key = getKey(chatId, userId);
  if (!sessions.has(key)) {
    sessions.set(key, { config: null, flow: null, startTime: null });
  }
  return sessions.get(key);
}

function parseCommand(text) {
  if (!text) return null;

  const match = text.match(/^\/parquimetro(?:@\w+)?(?:\s+(.+))?$/i);
  if (!match) return null;

  const words = match[1] ? match[1].trim().split(/\s+/) : [];
  return words[0] ? words[0].toLowerCase() : "config";
}

function formatDuration(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

function formatMoney(amount) {
  return `$${amount.toFixed(2)}`;
}

function formatRate(costo, tiempo) {
  const unit = tiempo === "horas" ? "hora" : "minuto";
  return `${formatMoney(costo)} por ${unit}`;
}

function parseNumber(value) {
  return Number(value.trim().replace(",", "."));
}

async function startConfig(bot, msg, session) {
  const chatId = msg.chat.id;

  if (session.startTime) {
    await bot.sendMessage(
      chatId,
      "Ya hay un parquimetro corriendo. Paralo con `/parquimetro detener` antes de configurar uno nuevo.",
      { reply_to_message_id: msg.message_id, parse_mode: "markdown" },
    );
    return;
  }

  session.flow = "waiting_cost";
  await bot.sendMessage(
    chatId,
    "Configurando el parquimetro. ¿Cuál es el costo por unidad de tiempo? (número, ej: 10)",
    { reply_to_message_id: msg.message_id, parse_mode: "markdown" },
  );
}

async function startTimer(bot, msg, session) {
  const chatId = msg.chat.id;

  if (!session.config || session.config.tiempo == null) {
    await bot.sendMessage(
      chatId,
      "Primero configurá el parquimetro con `/parquimetro`.",
      { reply_to_message_id: msg.message_id, parse_mode: "markdown" },
    );
    return;
  }

  if (session.startTime) {
    await bot.sendMessage(
      chatId,
      "El parquimetro ya está corriendo. Para frenarlo usá `/parquimetro detener`.",
      { reply_to_message_id: msg.message_id, parse_mode: "markdown" },
    );
    return;
  }

  session.startTime = Date.now();
  await bot.sendMessage(
    chatId,
    `Parquimetro arrancado: ${formatRate(session.config.costo, session.config.tiempo)}. Usá \`/parquimetro detener\` para calcular la tarifa.`,
    { reply_to_message_id: msg.message_id, parse_mode: "markdown" },
  );
}

async function stopTimer(bot, msg, session) {
  const chatId = msg.chat.id;

  if (!session.config || session.config.tiempo == null) {
    await bot.sendMessage(
      chatId,
      "Primero configurá el parquimetro con `/parquimetro`.",
      { reply_to_message_id: msg.message_id, parse_mode: "markdown" },
    );
    return;
  }

  if (!session.startTime) {
    await bot.sendMessage(
      chatId,
      "El parquimetro no está corriendo.",
      { reply_to_message_id: msg.message_id, parse_mode: "markdown" },
    );
    return;
  }

  const elapsedMs = Date.now() - session.startTime;
  const divisor = session.config.tiempo === "hours" ? 3600000 : 60000;
  const units = elapsedMs / divisor;
  const fare = session.config.costo * units;
  session.startTime = null;

  await bot.sendMessage(
    chatId,
    [
      `Tiempo corrido: ${formatDuration(elapsedMs)}`,
      `Tarifa: ${formatMoney(fare)}`,
    ].join("\n"),
    { reply_to_message_id: msg.message_id, parse_mode: "markdown" },
  );
}

async function cancelFlow(bot, msg, session) {
  const chatId = msg.chat.id;
  session.flow = null;
  await bot.sendMessage(
    chatId,
    "Configuración cancelada.",
    { reply_to_message_id: msg.message_id, parse_mode: "markdown" },
  );
}

async function handleFlowAnswer(bot, msg, session) {
  const chatId = msg.chat.id;
  const value = msg.text.trim();

  if (session.flow === "waiting_cost") {
    const costo = parseNumber(value);
    if (!isFinite(costo) || costo < 0) {
      await bot.sendMessage(
        chatId,
        "Ese costo no es válido. Ingresá un número, ej: 10.",
        { reply_to_message_id: msg.message_id, parse_mode: "markdown" },
      );
      return;
    }

    session.config = { costo, tiempo: null };
    session.flow = "waiting_time";
    await bot.sendMessage(
      chatId,
      "¿La tarifa es por minutos u horas? Respondé `minutos` o `horas`.",
      { reply_to_message_id: msg.message_id, parse_mode: "markdown" },
    );
    return;
  }

  if (session.flow === "waiting_time") {
    if (!session.config) {
      session.flow = null;
      return;
    }

    const tiempo = value.toLowerCase();
    if (!VALID_TIME_UNITS.includes(tiempo)) {
      await bot.sendMessage(
        chatId,
        "Opción inválida. Respondé `minutos` o `horas`.",
        { reply_to_message_id: msg.message_id, parse_mode: "markdown" },
      );
      return;
    }

    session.config.tiempo = tiempo;
    session.flow = null;
    await bot.sendMessage(
      chatId,
      `Listo. Tarifa configurada: ${formatRate(session.config.costo, session.config.tiempo)}. Usá \`/parquimetro empezar\` para arrancar.`,
      { reply_to_message_id: msg.message_id, parse_mode: "markdown" },
    );
  }
}

async function handleCommand(bot, msg) {
  const chatId = msg.chat.id;
  const session = getSession(chatId, msg.from.id);
  const action = parseCommand(msg.text);

  if (action === "config") {
    await startConfig(bot, msg, session);
  } else if (action === "empezar") {
    await startTimer(bot, msg, session);
  } else if (action === "detener") {
    await stopTimer(bot, msg, session);
  } else if (action === "cancelar") {
    await cancelFlow(bot, msg, session);
  } else {
    await bot.sendMessage(chatId, HELP_TEXT, {
      reply_to_message_id: msg.message_id,
      parse_mode: "markdown"
    });
  }
}

function setupParquimetro(bot) {
  bot.on("message", async (msg) => {
    if (!msg.text || !msg.from) return;

    const action = parseCommand(msg.text);
    if (action) {
      try {
        await handleCommand(bot, msg);
      } catch (err) {
        console.error("Failed to handle parquimetro command:", err.message);
      }
      return;
    }

    const session = getSession(msg.chat.id, msg.from.id);
    if (!session.flow) return;

    try {
      await handleFlowAnswer(bot, msg, session);
    } catch (err) {
      console.error("Failed to handle parquimetro flow answer:", err.message);
    }
  });
}

module.exports = setupParquimetro;

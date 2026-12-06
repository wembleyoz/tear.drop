// Vercel BotID: the browser proves it is a real visitor when it starts a conversation with the
// Witness. Every route checked with checkBotId() on the server must be listed here, or every request
// to it is taken for a bot.

import { initBotId } from "botid/client/core";

initBotId({
  protect: [{ path: "/api/session", method: "POST" }],
});

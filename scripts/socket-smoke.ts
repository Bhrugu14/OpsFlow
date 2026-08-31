// Quick manual check: `pnpm tsx --env-file=.env scripts/socket-smoke.ts <session-token>`
import { io } from "socket.io-client";

const token = process.argv[2];
const url = `http://localhost:${process.env.SOCKET_PORT ?? 3001}`;

const socket = io(url, { auth: { token }, reconnection: false });

socket.on("connect", () => {
  console.log("connected", socket.id);
  socket.emit("ticket:moved", { ticketId: "demo", status: "DONE" });
  setTimeout(() => process.exit(0), 500);
});

socket.on("connect_error", (error) => {
  console.log("connect_error:", error.message);
  process.exit(token ? 1 : 0);
});

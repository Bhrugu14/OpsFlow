import { createServer } from "node:http";
import { Server } from "socket.io";
import { verifySessionToken } from "@/lib/auth";
import { logger } from "@/lib/logger";

const port = Number(process.env.SOCKET_PORT ?? 3001);
const httpServer = createServer();
const io = new Server(httpServer, {
  cors: {
    origin: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
    credentials: true
  }
});

io.use(async (socket, next) => {
  const token = socket.handshake.auth.token;
  if (typeof token !== "string") return next(new Error("Authentication required"));

  try {
    const session = await verifySessionToken(token);
    socket.data.session = session;
    socket.join(`org:${session.organizationId}`);
    next();
  } catch {
    next(new Error("Invalid token"));
  }
});

io.on("connection", (socket) => {
  logger.info({ socketId: socket.id, organizationId: socket.data.session.organizationId }, "Socket connected");

  socket.on("ticket:moved", (payload) => {
    socket.to(`org:${socket.data.session.organizationId}`).emit("ticket:moved", payload);
  });
});

httpServer.listen(port, () => {
  logger.info({ port }, "OpsFlow WebSocket server started");
});

import { Worker } from "bullmq";
import { redis } from "@/lib/redis";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import type { NotificationJob } from "./queues";

new Worker<NotificationJob>(
  "notifications",
  async (job) => {
    const notification = await prisma.notification.create({ data: job.data });
    logger.info({ notificationId: notification.id, organizationId: job.data.organizationId }, "Notification delivered");
  },
  { connection: redis }
);

logger.info("OpsFlow notification worker started");

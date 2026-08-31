import { Queue } from "bullmq";
import { redis } from "@/lib/redis";

export type NotificationJob = {
  organizationId: string;
  userId: string;
  title: string;
  body: string;
};

export const notificationQueue = new Queue<NotificationJob>("notifications", {
  connection: redis
});

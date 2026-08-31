import { prisma } from "./prisma";
import { redis } from "./redis";
import { logger } from "./logger";

type OrgSummary = { id: string; name: string; slug: string };

// Redis is a cache, not a dependency: any failure falls back to Postgres.
export async function getCachedOrganization(organizationId: string): Promise<OrgSummary | null> {
  const cacheKey = `org:${organizationId}`;

  try {
    const cached = await redis.get(cacheKey);
    if (cached) return JSON.parse(cached) as OrgSummary;
  } catch (error) {
    logger.warn({ error, cacheKey }, "cache read failed");
  }

  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { id: true, name: true, slug: true }
  });

  if (organization) {
    try {
      await redis.set(cacheKey, JSON.stringify(organization), "EX", 300);
    } catch (error) {
      logger.warn({ error, cacheKey }, "cache write failed");
    }
  }

  return organization;
}

/**
 * Prisma Client Singleton — Infrastructure Layer
 *
 * Prisma 7 Breaking Change:
 *   - The `url` field is NO LONGER read from `schema.prisma`.
 *   - You MUST pass an explicit driver adapter to the PrismaClient constructor.
 *   - We use `@prisma/adapter-pg` (node-postgres) as the adapter.
 *
 * Singleton Pattern (Next.js HMR-safe):
 *   During development, Next.js Hot Module Replacement destroys and re-creates
 *   modules on every file change. Without the `global` guard, each reload would
 *   create a new PrismaClient, quickly exhausting the database connection pool.
 *
 *   Solution: store the instance on the Node.js `globalThis` object which
 *   persists across HMR cycles. In production this branch is never hit
 *   because modules are loaded once and cached for the lifetime of the process.
 *
 * Usage:
 *   import { prisma } from '@/infrastructure/database/prisma.client';
 */

import { PrismaClient }   from '@/generated/prisma/client';
import { PrismaPg }       from '@prisma/adapter-pg';

// ── Type-safe global cache (HMR guard) ─────────────────────────────────────

const globalForPrisma = globalThis as typeof globalThis & {
  __prismaInstance?: PrismaClient;
};

// ── Factory — creates the client with the pg adapter ───────────────────────

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error(
      '[PrismaClient] DATABASE_URL environment variable is not set.\n' +
      'Add it to your .env file: DATABASE_URL="postgresql://user:pass@host:5432/dbname"',
    );
  }

  const adapter = new PrismaPg({ connectionString });

  return new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);
}

// ── Singleton export ────────────────────────────────────────────────────────

/**
 * The shared PrismaClient instance.
 * - Development: reuses the cached instance across HMR cycles.
 * - Production : created once at module load, never garbage-collected.
 */
export const prisma: PrismaClient =
  globalForPrisma.__prismaInstance ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') {
  // Cache on globalThis so the next HMR reload reuses this instance.
  globalForPrisma.__prismaInstance = prisma;
}

/**
 * Prisma User Repository — Infrastructure Layer
 *
 * Implements IUserRepository using Prisma ORM.
 *
 * Anti-corruption Layer:
 *   Prisma's JsonValue for `notificationPreferences` is cast and validated
 *   into the typed INotificationPreferences domain shape here.
 *   No consumer above this layer ever touches raw Prisma types.
 */

import type { PrismaClient, User as PrismaUser } from '@/generated/prisma/client';
import type {
  IUserRepository,
  UserFilters,
} from '@/domain/repositories/user.repository.interface';
import type { IUser, UserRole, INotificationPreferences } from '@/domain/entities/user.entity';
import { defaultNotificationPreferences } from '@/domain/entities/user.entity';
import { Logger } from '@/infrastructure/logger/logger';

const logger = Logger.getInstance('PrismaUserRepository');

// ── Domain ↔ Prisma mapper ─────────────────────────────────────────────────

/**
 * Safely casts the JSON column back to INotificationPreferences.
 * Falls back to defaults if the stored JSON is malformed or missing fields.
 */
function parseNotificationPreferences(raw: unknown): INotificationPreferences {
  const defaults = defaultNotificationPreferences();
  if (!raw || typeof raw !== 'object') return defaults;

  const json = raw as Record<string, unknown>;

  const parseChannel = (ch: unknown) => {
    if (!ch || typeof ch !== 'object') return { enabled: false };
    const c = ch as Record<string, unknown>;
    return {
      enabled:         typeof c['enabled'] === 'boolean' ? c['enabled'] : false,
      subscribedTypes: Array.isArray(c['subscribedTypes']) ? c['subscribedTypes'] : undefined,
    };
  };

  return {
    push:       parseChannel(json['push'])       ?? defaults.push,
    email:      parseChannel(json['email'])      ?? defaults.email,
    sms:        parseChannel(json['sms'])        ?? defaults.sms,
    quietHours: (json['quietHours'] as INotificationPreferences['quietHours']) ?? undefined,
  };
}

/**
 * Maps a raw Prisma User row to the domain IUser entity.
 */
function toDomain(row: PrismaUser): IUser {
  return Object.freeze({
    id:                     row.id,
    name:                   row.name,
    email:                  row.email,
    role:                   row.role as UserRole,
    department:             row.department ?? undefined,
    institutionId:          row.institutionId ?? undefined,
    isActive:               row.isActive,
    createdAt:              row.createdAt,
    notificationPreferences: parseNotificationPreferences(row.notificationPreferences),
  });
}

/**
 * Maps a domain IUser entity to Prisma create/update input.
 */
function toPrisma(user: IUser) {
  return {
    id:                     user.id,
    name:                   user.name,
    email:                  user.email,
    role:                   user.role,
    department:             user.department ?? null,
    institutionId:          user.institutionId ?? null,
    isActive:               user.isActive,
    createdAt:              user.createdAt,
    notificationPreferences: user.notificationPreferences as object,
  };
}

// ── Repository Implementation ───────────────────────────────────────────────

export class PrismaUserRepository implements IUserRepository {

  constructor(private readonly db: PrismaClient) {}

  // ── save (upsert) ─────────────────────────────────────────────────────

  async save(user: IUser): Promise<IUser> {
    logger.debug('Upserting user.', { id: user.id, email: user.email });

    const data = toPrisma(user);
    const row = await this.db.user.upsert({
      where:  { id: user.id },
      create: data,
      update: {
        name:                   data.name,
        role:                   data.role,
        department:             data.department,
        institutionId:          data.institutionId,
        isActive:               data.isActive,
        notificationPreferences: data.notificationPreferences,
      },
    });

    logger.info('User upserted.', { id: row.id });
    return toDomain(row);
  }

  // ── findById ──────────────────────────────────────────────────────────

  async findById(id: string): Promise<IUser | null> {
    const row = await this.db.user.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  }

  // ── findByEmail ───────────────────────────────────────────────────────

  async findByEmail(email: string): Promise<IUser | null> {
    const row = await this.db.user.findUnique({ where: { email } });
    return row ? toDomain(row) : null;
  }

  // ── findAll ───────────────────────────────────────────────────────────

  async findAll(filters?: UserFilters): Promise<IUser[]> {
    const rows = await this.db.user.findMany({
      where: {
        ...(filters?.role       ? { role: filters.role }         : {}),
        ...(filters?.department ? { department: filters.department } : {}),
        ...(filters?.activeOnly ? { isActive: true }             : {}),
      },
      orderBy: { name: 'asc' },
    });
    return rows.map(toDomain);
  }

  // ── findByRole ────────────────────────────────────────────────────────

  async findByRole(role: UserRole): Promise<IUser[]> {
    logger.debug('findByRole.', { role });
    const rows = await this.db.user.findMany({
      where:   { role },
      orderBy: { name: 'asc' },
    });
    return rows.map(toDomain);
  }

  // ── findByNotificationPreference ──────────────────────────────────────

  async findByNotificationPreference(announcementType: string): Promise<IUser[]> {
    // Fetch all active users; filter in-memory since JSON querying
    // for nested array fields is complex and DB-vendor-specific.
    // In a production system with high user counts, consider a separate
    // user_subscriptions join table for efficient querying.
    const rows = await this.db.user.findMany({ where: { isActive: true } });

    return rows.map(toDomain).filter((user) => {
      const prefs = user.notificationPreferences;
      // User receives if ANY channel is enabled AND the type is subscribed
      return ['push', 'email', 'sms'].some((ch) => {
        const pref = prefs[ch as keyof typeof prefs];
        if (!pref || typeof pref !== 'object' || !('enabled' in pref)) return false;
        const { enabled, subscribedTypes } = pref as { enabled: boolean; subscribedTypes?: string[] };
        if (!enabled) return false;
        if (!subscribedTypes || subscribedTypes.length === 0) return true; // no filter = all types
        return subscribedTypes.includes(announcementType);
      });
    });
  }

  // ── deactivate ────────────────────────────────────────────────────────

  async deactivate(id: string): Promise<boolean> {
    try {
      await this.db.user.update({ where: { id }, data: { isActive: false } });
      logger.info('User deactivated.', { id });
      return true;
    } catch {
      logger.warn('Deactivate failed — not found.', { id });
      return false;
    }
  }
}

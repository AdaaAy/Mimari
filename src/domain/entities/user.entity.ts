/**
 * User Domain Entity
 *
 * Pure TypeScript — zero framework/ORM dependencies.
 * Represents any person who interacts with the campus system.
 *
 * SOLID compliance:
 *   - SRP: This file owns ONLY User shape, roles, and notification preferences.
 *   - ISP: INotificationPreferences is isolated so it can evolve independently.
 *   - DIP: Application layer depends on IUser, never on Prisma's User model.
 */

import type { AnnouncementType } from '@/domain/entities/announcement.entity';

// ---------------------------------------------------------------------------
// Role
// ---------------------------------------------------------------------------

/**
 * System-level role of a user.
 * Drives both authorization and announcement targeting.
 */
export type UserRole = 'STUDENT' | 'TEACHER' | 'ADMIN';

// ---------------------------------------------------------------------------
// Notification channel preferences
// ---------------------------------------------------------------------------

/**
 * Granular per-channel notification settings.
 * Follows ISP — consumers that only care about push settings get only push.
 */
export interface INotificationChannelSettings {
  /** Whether this channel is globally enabled for the user. */
  readonly enabled: boolean;

  /**
   * Announcement types the user wants to receive on this channel.
   * If undefined or empty, all types are delivered (opt-out model).
   */
  readonly subscribedTypes?: AnnouncementType[];
}

/**
 * Full notification preferences for a user — one entry per delivery channel.
 */
export interface INotificationPreferences {
  /** In-app / web push notifications. */
  readonly push: INotificationChannelSettings;

  /** E-mail notifications. */
  readonly email: INotificationChannelSettings;

  /** SMS text-message notifications. */
  readonly sms: INotificationChannelSettings;

  /**
   * Quiet hours: notifications are queued (not sent) during this window.
   * Example: { start: "22:00", end: "07:00" }
   */
  readonly quietHours?: {
    readonly start: string; // HH:mm (24h)
    readonly end: string;   // HH:mm (24h)
  };
}

// ---------------------------------------------------------------------------
// Core User interface
// ---------------------------------------------------------------------------

/**
 * The canonical User entity as understood by the domain.
 * Infrastructure layers (Prisma) MUST map their models TO this interface.
 */
export interface IUser {
  /** Unique identifier (UUID v4). */
  readonly id: string;

  /** Full display name. */
  readonly name: string;

  /** Unique, verified institutional e-mail address. */
  readonly email: string;

  /** Domain role that drives targeting and authorization. */
  readonly role: UserRole;

  /**
   * Department or faculty the user belongs to.
   * Optional for admins; required for students and teachers.
   */
  readonly department?: string;

  /**
   * Institutional student/staff number.
   * Populated for STUDENT and TEACHER roles; absent for ADMIN.
   */
  readonly institutionId?: string;

  /** Per-channel notification configuration. */
  readonly notificationPreferences: INotificationPreferences;

  /** Account creation timestamp. */
  readonly createdAt: Date;

  /** Whether the account is active and can log in. */
  readonly isActive: boolean;
}

// ---------------------------------------------------------------------------
// Default preferences factory helper (pure function — no class needed)
// ---------------------------------------------------------------------------

/**
 * Returns a safe default INotificationPreferences object for new users.
 * Extracted here so both infrastructure mappers and tests can reuse it
 * without duplicating the defaults.
 */
export function defaultNotificationPreferences(): INotificationPreferences {
  return {
    push:  { enabled: true,  subscribedTypes: undefined },
    email: { enabled: true,  subscribedTypes: undefined },
    sms:   { enabled: false, subscribedTypes: undefined },
  };
}

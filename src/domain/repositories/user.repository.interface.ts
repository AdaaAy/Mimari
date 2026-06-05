/**
 * User Repository Interface — Domain Layer
 *
 * Defines the persistence contract for Users.
 * The Domain layer OWNS this interface; Infrastructure implements it.
 *
 * DIP: Use cases depend on IUserRepository, never on Prisma directly.
 */

import type { IUser, UserRole } from '@/domain/entities/user.entity';

// ---------------------------------------------------------------------------
// Query options
// ---------------------------------------------------------------------------

export interface UserFilters {
  /** Filter by role. */
  readonly role?: UserRole;

  /** Filter by department code. */
  readonly department?: string;

  /** When true, return only accounts where isActive = true. */
  readonly activeOnly?: boolean;
}

// ---------------------------------------------------------------------------
// Repository interface
// ---------------------------------------------------------------------------

export interface IUserRepository {
  /**
   * Persist a new or updated User (upsert by ID).
   *
   * @returns The saved entity.
   */
  save(user: IUser): Promise<IUser>;

  /**
   * Retrieve a single User by their unique ID.
   *
   * @returns The entity, or `null` if not found.
   */
  findById(id: string): Promise<IUser | null>;

  /**
   * Retrieve a User by their institutional e-mail address.
   *
   * @returns The entity, or `null` if not found.
   */
  findByEmail(email: string): Promise<IUser | null>;

  /**
   * Retrieve all Users, optionally filtered.
   *
   * @param filters - Optional query parameters.
   */
  findAll(filters?: UserFilters): Promise<IUser[]>;

  /**
   * Retrieve all Users with a specific role.
   * Convenience wrapper around findAll({ role }) kept explicit for readability.
   *
   * @param role - The UserRole to filter by.
   */
  findByRole(role: UserRole): Promise<IUser[]>;

  /**
   * Retrieve all Users who are subscribed to receive notifications
   * for the given announcement type through at least one channel.
   *
   * Used by the NotificationCenter to resolve recipients before notifying.
   *
   * @param announcementType - The type string from the Announcement entity.
   */
  findByNotificationPreference(announcementType: string): Promise<IUser[]>;

  /**
   * Soft-delete a User account (isActive = false).
   *
   * @returns true if found and deactivated, false otherwise.
   */
  deactivate(id: string): Promise<boolean>;
}

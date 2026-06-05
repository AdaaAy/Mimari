/**
 * Announcement Repository Interface — Domain Layer
 *
 * Defines the persistence contract for Announcements.
 * The Domain layer OWNS this interface; Infrastructure implements it.
 *
 * DIP: Use cases depend on IAnnouncementRepository, never on Prisma directly.
 * LSP: Any concrete implementation must be a drop-in replacement.
 */

import type { IAnnouncement, AnnouncementType, AudienceRole } from '@/domain/entities/announcement.entity';

// ---------------------------------------------------------------------------
// Query filter options
// ---------------------------------------------------------------------------

export interface AnnouncementFilters {
  /** Filter by one or more announcement types. */
  readonly types?: AnnouncementType[];

  /** Filter by target audience. */
  readonly targetAudience?: AudienceRole;

  /** When true, return only active (non-expired, isActive=true) announcements. */
  readonly activeOnly?: boolean;

  /** Pagination — zero-based page index. */
  readonly page?: number;

  /** Pagination — number of records per page. Defaults to 20. */
  readonly pageSize?: number;
}

export interface PaginatedResult<T> {
  readonly data: T[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
  readonly totalPages: number;
}

// ---------------------------------------------------------------------------
// Repository interface
// ---------------------------------------------------------------------------

export interface IAnnouncementRepository {
  /**
   * Persist a new or updated Announcement.
   * If an entity with the same ID already exists, it is overwritten (upsert).
   *
   * @returns The saved entity (with any server-generated fields populated).
   */
  save(announcement: IAnnouncement): Promise<IAnnouncement>;

  /**
   * Retrieve a single Announcement by its unique ID.
   *
   * @returns The entity, or `null` if not found.
   */
  findById(id: string): Promise<IAnnouncement | null>;

  /**
   * Retrieve a paginated, optionally filtered list of Announcements.
   *
   * @param filters - Optional query parameters.
   */
  findAll(filters?: AnnouncementFilters): Promise<PaginatedResult<IAnnouncement>>;

  /**
   * Retrieve all Announcements authored by a specific user.
   *
   * @param authorId - The User ID of the author.
   */
  findByAuthor(authorId: string): Promise<IAnnouncement[]>;

  /**
   * Soft-delete an Announcement by setting isActive = false.
   *
   * @returns true if the entity was found and deactivated, false otherwise.
   */
  deactivate(id: string): Promise<boolean>;

  /**
   * Permanently remove an Announcement.
   * Prefer `deactivate` for audit trail — use this only for hard deletes.
   *
   * @returns true if deleted, false if not found.
   */
  delete(id: string): Promise<boolean>;
}

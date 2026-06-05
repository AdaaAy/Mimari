/**
 * Announcement Factory Interface — Application Layer
 *
 * Defines the Abstract Factory contract for creating Announcement entities.
 * Concrete implementations live in src/infrastructure/ — the application
 * layer only depends on this abstraction (Dependency Inversion Principle).
 *
 * Factory Pattern rationale:
 *   - Centralises validation and default-value assignment.
 *   - Prevents scattered `new`-style construction in use cases.
 *   - Allows swapping concrete factories (e.g. test doubles) without
 *     modifying any use-case code.
 */

import type {
  IAnnouncement,
  AnnouncementType,
  AnnouncementPriority,
  AudienceRole,
} from '@/domain/entities/announcement.entity';

// ---------------------------------------------------------------------------
// Input DTO (creation payload)
// ---------------------------------------------------------------------------

/**
 * The raw data required to create a new Announcement.
 * Does NOT include system-generated fields (id, createdAt, isActive).
 *
 * Validated at the Application boundary before being passed to the factory.
 */
export interface CreateAnnouncementInput {
  readonly title: string;
  readonly content: string;
  readonly type: AnnouncementType;
  readonly priority: AnnouncementPriority;
  readonly targetAudience: AudienceRole;
  readonly authorId: string;
  readonly publishedAt: Date;
  readonly expiresAt?: Date;
  readonly attachmentUrl?: string;
}

// ---------------------------------------------------------------------------
// Update DTO (partial mutation payload)
// ---------------------------------------------------------------------------

/**
 * Partial fields allowed when updating an existing Announcement.
 * ID and author are immutable after creation.
 */
export type UpdateAnnouncementInput = Partial<
  Pick<
    IAnnouncement,
    | 'title'
    | 'content'
    | 'type'
    | 'priority'
    | 'targetAudience'
    | 'publishedAt'
    | 'expiresAt'
    | 'attachmentUrl'
    | 'isActive'
  >
>;

// ---------------------------------------------------------------------------
// Abstract Factory interface
// ---------------------------------------------------------------------------

/**
 * Contract that any concrete AnnouncementFactory must fulfil.
 *
 * Concrete implementations:
 *   - ConcreteAnnouncementFactory (Infrastructure/Prisma-aware)
 *   - InMemoryAnnouncementFactory (Testing / in-memory)
 */
export interface IAnnouncementFactory {
  /**
   * Create a fully initialised IAnnouncement domain entity.
   * The factory is responsible for:
   *   - Generating a unique ID
   *   - Setting createdAt to now
   *   - Defaulting isActive to true
   *   - Validating required fields
   *
   * @throws {DomainValidationError} if the input violates domain rules.
   */
  create(input: CreateAnnouncementInput): IAnnouncement;

  /**
   * Apply a partial update to an existing entity and return a new, immutable
   * entity instance (no mutation of the original).
   *
   * @param existing - The current, persisted entity.
   * @param changes  - The subset of fields to update.
   */
  update(existing: IAnnouncement, changes: UpdateAnnouncementInput): IAnnouncement;
}

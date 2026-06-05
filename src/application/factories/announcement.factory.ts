/**
 * Concrete Announcement Factory — Application Layer
 *
 * Implements IAnnouncementFactory: creates and updates IAnnouncement entities.
 *
 * Factory Pattern responsibilities fulfilled here:
 *   - UUID generation (crypto.randomUUID — Node.js built-in, no deps)
 *   - Default field assignment (createdAt, isActive)
 *   - Domain invariant validation before the entity is handed back
 *   - Type-specific creation helpers (createExam, createEvent, createFoodMenu…)
 *     that pre-fill sensible defaults per AnnouncementType.
 *
 * SOLID:
 *   - SRP  : Only creates/updates Announcement entities.
 *   - OCP  : Add a new type-specific helper without touching existing ones.
 *   - DIP  : Consumers (use cases) depend on IAnnouncementFactory, not this class.
 */

import { randomUUID } from 'crypto';

import type {
  IAnnouncementFactory,
  CreateAnnouncementInput,
  UpdateAnnouncementInput,
} from '@/application/factories/announcement-factory.interface';
import type { IAnnouncement } from '@/domain/entities/announcement.entity';

// ---------------------------------------------------------------------------
// Domain validation error
// ---------------------------------------------------------------------------

export class AnnouncementValidationError extends Error {
  constructor(message: string) {
    super(`[AnnouncementFactory] Validation failed: ${message}`);
    this.name = 'AnnouncementValidationError';
  }
}

// ---------------------------------------------------------------------------
// Concrete Factory
// ---------------------------------------------------------------------------

export class AnnouncementFactory implements IAnnouncementFactory {

  // ── Private validation ──────────────────────────────────────────────────

  private validate(input: CreateAnnouncementInput): void {
    if (!input.title || input.title.trim().length === 0) {
      throw new AnnouncementValidationError('title is required.');
    }
    if (input.title.length > 120) {
      throw new AnnouncementValidationError('title must not exceed 120 characters.');
    }
    if (!input.content || input.content.trim().length === 0) {
      throw new AnnouncementValidationError('content is required.');
    }
    if (!input.authorId) {
      throw new AnnouncementValidationError('authorId is required.');
    }
    if (input.expiresAt && input.expiresAt <= input.publishedAt) {
      throw new AnnouncementValidationError('expiresAt must be after publishedAt.');
    }
  }

  // ── IAnnouncementFactory implementation ────────────────────────────────

  /**
   * Create a fully initialised, immutable IAnnouncement entity.
   * The returned object is frozen to prevent accidental mutation.
   */
  public create(input: CreateAnnouncementInput): IAnnouncement {
    this.validate(input);

    const entity: IAnnouncement = Object.freeze({
      id:             randomUUID(),
      title:          input.title.trim(),
      content:        input.content.trim(),
      type:           input.type,
      priority:       input.priority,
      targetAudience: input.targetAudience,
      authorId:       input.authorId,
      publishedAt:    input.publishedAt,
      expiresAt:      input.expiresAt,
      attachmentUrl:  input.attachmentUrl,
      createdAt:      new Date(),
      isActive:       true,
    });

    return entity;
  }

  /**
   * Return a new immutable entity that merges `changes` into `existing`.
   * The original object is never mutated (immutability preserved).
   */
  public update(
    existing: IAnnouncement,
    changes: UpdateAnnouncementInput,
  ): IAnnouncement {
    return Object.freeze({ ...existing, ...changes });
  }

  // ── Type-specific convenience factories (OCP — additive only) ──────────

  /** Create an EXAM announcement with CRITICAL priority by default. */
  public createExam(
    base: Omit<CreateAnnouncementInput, 'type' | 'priority'>,
  ): IAnnouncement {
    return this.create({ ...base, type: 'EXAM', priority: 'HIGH' });
  }

  /** Create an EVENT announcement with MEDIUM priority by default. */
  public createEvent(
    base: Omit<CreateAnnouncementInput, 'type' | 'priority'>,
  ): IAnnouncement {
    return this.create({ ...base, type: 'EVENT', priority: 'MEDIUM' });
  }

  /** Create a FOOD_MENU announcement with LOW priority by default. */
  public createFoodMenu(
    base: Omit<CreateAnnouncementInput, 'type' | 'priority'>,
  ): IAnnouncement {
    return this.create({ ...base, type: 'FOOD_MENU', priority: 'LOW' });
  }

  /** Create a LIBRARY announcement with MEDIUM priority by default. */
  public createLibrary(
    base: Omit<CreateAnnouncementInput, 'type' | 'priority'>,
  ): IAnnouncement {
    return this.create({ ...base, type: 'LIBRARY', priority: 'MEDIUM' });
  }

  /** Create a GENERAL announcement with LOW priority by default. */
  public createGeneral(
    base: Omit<CreateAnnouncementInput, 'type' | 'priority'>,
  ): IAnnouncement {
    return this.create({ ...base, type: 'GENERAL', priority: 'LOW' });
  }
}

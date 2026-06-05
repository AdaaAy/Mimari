/**
 * PublishAnnouncementUseCase — Application Layer
 *
 * Orchestrates the full "publish an announcement" workflow:
 *
 *   1. Validate and create the domain entity via IAnnouncementFactory.
 *   2. Persist the entity via IAnnouncementRepository.
 *   3. Notify all registered observers via the Singleton NotificationCenter.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * SOLID compliance:
 *   SRP  — This class has exactly ONE job: publish an announcement end-to-end.
 *   OCP  — Adding new observers or channels doesn't touch this class.
 *   DIP  — Constructor depends on interfaces only; no concrete class imported.
 * ──────────────────────────────────────────────────────────────────────────
 *
 * Dependency Injection pattern:
 *   All collaborators are injected through the constructor.
 *   The DI container (Faz 5) will wire concrete implementations at startup.
 */

import type { IAnnouncementFactory, CreateAnnouncementInput } from '@/application/factories/announcement-factory.interface';
import type { IAnnouncementRepository } from '@/domain/repositories/announcement.repository.interface';
import type { IAnnouncement } from '@/domain/entities/announcement.entity';
import { NotificationCenter } from '@/application/services/notification-center.service';
import { Logger } from '@/infrastructure/logger/logger';

const logger = Logger.getInstance('PublishAnnouncementUseCase');

// ---------------------------------------------------------------------------
// I/O contracts for this use case
// ---------------------------------------------------------------------------

/** Input DTO — what the caller (API Route / Server Action) must supply. */
export type PublishAnnouncementInput = CreateAnnouncementInput;

/** Output DTO — what the caller receives on success. */
export interface PublishAnnouncementOutput {
  readonly announcement: IAnnouncement;
  readonly notifiedObservers: number;
}

// ---------------------------------------------------------------------------
// Domain-level error for this use case
// ---------------------------------------------------------------------------

export class PublishAnnouncementError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(`[PublishAnnouncementUseCase] ${message}`);
    this.name = 'PublishAnnouncementError';
  }
}

// ---------------------------------------------------------------------------
// Use Case
// ---------------------------------------------------------------------------

export class PublishAnnouncementUseCase {
  /**
   * @param announcementFactory  - Creates/validates the Announcement entity (DIP).
   * @param announcementRepo     - Persists the entity (DIP — interface only).
   * @param notificationCenter   - Singleton Subject; notifies all observers.
   */
  constructor(
    private readonly announcementFactory: IAnnouncementFactory,
    private readonly announcementRepo: IAnnouncementRepository,
    // NotificationCenter is a Singleton so we accept the instance, not the class.
    private readonly notificationCenter: NotificationCenter = NotificationCenter.getInstance(),
  ) {}

  /**
   * Execute the publish workflow.
   *
   * @param input - Validated DTO from the presentation layer.
   * @returns The persisted announcement and the count of notified observers.
   * @throws  PublishAnnouncementError on any failure.
   */
  public async execute(
    input: PublishAnnouncementInput,
  ): Promise<PublishAnnouncementOutput> {
    logger.info('Publishing announcement…', {
      title:          input.title,
      type:           input.type,
      priority:       input.priority,
      targetAudience: input.targetAudience,
      authorId:       input.authorId,
    });

    // ── Step 1: Create the domain entity ──────────────────────────────────
    let announcement: IAnnouncement;
    try {
      announcement = this.announcementFactory.create(input);
    } catch (err) {
      logger.error('Factory rejected input.', err);
      const msg = err instanceof Error ? err.message : 'Unknown error';
      throw new PublishAnnouncementError(`Invalid announcement data. ${msg}`, err);
    }

    // ── Step 2: Persist via repository ────────────────────────────────────
    let saved: IAnnouncement;
    try {
      saved = await this.announcementRepo.save(announcement);
      logger.info('Announcement persisted.', { id: saved.id });
    } catch (err) {
      logger.error('Repository save failed.', err, { id: announcement.id });
      const msg = err instanceof Error ? err.message : 'Unknown error';
      throw new PublishAnnouncementError(`Failed to persist announcement. ${msg}`, err);
    }

    // ── Step 3: Notify observers ───────────────────────────────────────────
    const observerCount = this.notificationCenter.observerCount;
    try {
      await this.notificationCenter.notify(saved);
      logger.info('Observers notified successfully.', {
        id:            saved.id,
        observerCount,
      });
    } catch (err) {
      // Notification failures are non-fatal — the announcement is already saved.
      logger.error('Notification dispatch encountered an error.', err, {
        id: saved.id,
      });
    }

    return {
      announcement:      saved,
      notifiedObservers: observerCount,
    };
  }
}

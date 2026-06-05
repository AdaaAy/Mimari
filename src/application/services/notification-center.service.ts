/**
 * NotificationCenter Service — Application Layer
 *
 * Implements ISubject<IAnnouncement>: the "broadcaster" in the Observer Pattern.
 * Also implemented as a **Singleton** so that the entire application shares
 * one consistent observer registry throughout its lifetime.
 *
 * Responsibilities (SRP):
 *   - Maintain the ordered list of registered IObserver<IAnnouncement> instances.
 *   - Dispatch (notify) all observers when a new announcement is published.
 *   - Provide attach/detach lifecycle management.
 *
 * Design note:
 *   NotificationCenter is intentionally unaware of *how* each observer
 *   delivers its notification. It just calls observer.update(announcement).
 *   This keeps the Subject decoupled from all channel-specific logic (OCP).
 */

import type { IAnnouncementObserver, IAnnouncementSubject } from '@/domain/interfaces/observer.interface';
import type { IAnnouncement } from '@/domain/entities/announcement.entity';
import { Logger } from '@/infrastructure/logger/logger';

const logger = Logger.getInstance('NotificationCenter');

export class NotificationCenter implements IAnnouncementSubject {

  // ── Singleton mechanics ─────────────────────────────────────────────────
  private static instance: NotificationCenter | null = null;

  /** Ordered list of currently registered observers. */
  private readonly observers: IAnnouncementObserver[] = [];

  private constructor() {
    logger.debug('NotificationCenter instance created.');
  }

  /**
   * Returns the shared NotificationCenter, creating it on first call.
   * Thread safety is handled at the Node.js event-loop level (single-threaded).
   */
  public static getInstance(): NotificationCenter {
    if (NotificationCenter.instance === null) {
      NotificationCenter.instance = new NotificationCenter();
    }
    return NotificationCenter.instance;
  }

  // ── ISubject implementation ─────────────────────────────────────────────

  /**
   * Register an observer to receive future announcement notifications.
   * Idempotent — attaching the same observer twice has no effect.
   */
  public attach(observer: IAnnouncementObserver): void {
    if (this.observers.includes(observer)) {
      logger.warn('Observer already attached — skipping.', {
        observer: observer.constructor.name,
      });
      return;
    }
    this.observers.push(observer);
    logger.info('Observer attached.', {
      observer:      observer.constructor.name,
      totalObservers: this.observers.length,
    });
  }

  /**
   * Unregister a previously attached observer.
   * Safe to call even if the observer is not currently registered.
   */
  public detach(observer: IAnnouncementObserver): void {
    const index = this.observers.indexOf(observer);
    if (index === -1) {
      logger.warn('Observer not found — nothing to detach.', {
        observer: observer.constructor.name,
      });
      return;
    }
    this.observers.splice(index, 1);
    logger.info('Observer detached.', {
      observer:      observer.constructor.name,
      totalObservers: this.observers.length,
    });
  }

  /**
   * Dispatch the announcement to every registered observer.
   * Observers are notified sequentially; failures are caught and logged
   * so that one broken observer does not block the rest.
   */
  public async notify(announcement: IAnnouncement): Promise<void> {
    logger.info('Notifying observers.', {
      announcementId: announcement.id,
      title:          announcement.title,
      observerCount:  this.observers.length,
    });

    for (const observer of this.observers) {
      try {
        await observer.update(announcement);
      } catch (err) {
        logger.error(
          `Observer "${observer.constructor.name}" threw during update.`,
          err,
          { announcementId: announcement.id },
        );
        // Continue to the next observer — partial failure is tolerated.
      }
    }
  }

  // ── Introspection helpers ───────────────────────────────────────────────

  /** Returns the count of currently attached observers. */
  public get observerCount(): number {
    return this.observers.length;
  }

  // ── Test helper ─────────────────────────────────────────────────────────

  /** ⚠️ TESTING ONLY — resets singleton and clears observer list. */
  public static resetInstance(): void {
    NotificationCenter.instance = null;
  }
}

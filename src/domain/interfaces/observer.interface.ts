/**
 * Observer Pattern — Domain Layer
 *
 * Framework-agnostic, pure TypeScript.
 * Follows the SOLID Interface Segregation Principle:
 *   - IObserver  → concerns only the "receiving" side (update)
 *   - ISubject   → concerns only the "broadcasting" side (attach/detach/notify)
 *
 * Usage:
 *   - Notification channels (Email, Push, SMS) implement IObserver<IAnnouncement>
 *   - AnnouncementPublisher implements ISubject<IAnnouncement>
 */

import type { IAnnouncement } from '@/domain/entities/announcement.entity';

// ---------------------------------------------------------------------------
// Generic Observer
// ---------------------------------------------------------------------------

/**
 * Any object that wants to be notified of changes to a Subject.
 *
 * @template T - The payload type the observer will receive.
 */
export interface IObserver<T = IAnnouncement> {
  /**
   * Called by the Subject when the observed state changes.
   *
   * @param payload - The event payload describing what changed.
   */
  update(payload: T): void | Promise<void>;
}

// ---------------------------------------------------------------------------
// Generic Subject (Observable)
// ---------------------------------------------------------------------------

/**
 * Any object that maintains a list of observers and can notify them.
 *
 * @template T - The payload type that will be dispatched to observers.
 */
export interface ISubject<T = IAnnouncement> {
  /**
   * Register an observer to receive future notifications.
   *
   * @param observer - The observer to attach.
   */
  attach(observer: IObserver<T>): void;

  /**
   * Unregister a previously attached observer.
   *
   * @param observer - The observer to detach.
   */
  detach(observer: IObserver<T>): void;

  /**
   * Dispatch the current state / event payload to all registered observers.
   *
   * @param payload - The data to broadcast.
   */
  notify(payload: T): void | Promise<void>;
}

// ---------------------------------------------------------------------------
// Specialised convenience aliases used by the announcement domain
// ---------------------------------------------------------------------------

/**
 * An observer that reacts to announcement-related events.
 * Concrete implementations: EmailNotificationObserver, PushNotificationObserver, SmsNotificationObserver.
 */
export type IAnnouncementObserver = IObserver<IAnnouncement>;

/**
 * A subject that broadcasts announcement-related events to its observers.
 * Concrete implementation: AnnouncementPublisher (Infrastructure layer).
 */
export type IAnnouncementSubject = ISubject<IAnnouncement>;

/**
 * Notification Factory Interface — Application Layer
 *
 * Defines the Abstract Factory contract for creating notification channel
 * handlers. The Factory Pattern allows the Application layer to request
 * "the right channel" at runtime without knowing which concrete class
 * (Email vs. Push vs. SMS) is actually instantiated.
 *
 * Combined with the Observer Pattern:
 *   - INotificationFactory produces INotificationChannel objects.
 *   - Those channel objects implement IAnnouncementObserver from the domain.
 *   - The Subject (AnnouncementPublisher) calls notify() without knowing
 *     which channels are attached — pure Open/Closed compliance.
 */

import type { IAnnouncement } from '@/domain/entities/announcement.entity';
import type { IUser } from '@/domain/entities/user.entity';

// ---------------------------------------------------------------------------
// Notification delivery result
// ---------------------------------------------------------------------------

/**
 * Standard result envelope returned by every notification channel after
 * attempting delivery. Used by monitoring / logging in the application layer.
 */
export interface INotificationResult {
  /** Which channel produced this result. */
  readonly channel: NotificationChannel;

  /** Whether the notification was accepted for delivery. */
  readonly success: boolean;

  /**
   * Provider-level message ID for tracing (e.g. Firebase message id,
   * SendGrid message id). Undefined on failure.
   */
  readonly externalId?: string;

  /** Human-readable failure reason, present only when success === false. */
  readonly errorMessage?: string;

  /** Timestamp when the attempt was made. */
  readonly attemptedAt: Date;
}

// ---------------------------------------------------------------------------
// Notification channel discriminant
// ---------------------------------------------------------------------------

/** Supported delivery channels. Extend here to add new channels (OCP). */
export type NotificationChannel = 'EMAIL' | 'SMS' | 'PUSH' | 'IN_APP';

// ---------------------------------------------------------------------------
// Channel handler interface (also acts as IAnnouncementObserver)
// ---------------------------------------------------------------------------

/**
 * A single delivery channel that can send an announcement to a set of users.
 *
 * Each concrete implementation (EmailChannel, SmsChannel, PushChannel)
 * also implements IAnnouncementObserver so it can be directly attached to
 * the AnnouncementPublisher Subject.
 */
export interface INotificationChannel {
  /** Identifies which channel this handler represents. */
  readonly channel: NotificationChannel;

  /**
   * Send the announcement to all qualifying recipients.
   *
   * @param announcement - The announcement to deliver.
   * @param recipients   - The users who should receive the notification.
   * @returns A result per user, or a single aggregated result.
   */
  send(
    announcement: IAnnouncement,
    recipients: IUser[],
  ): Promise<INotificationResult>;

  /**
   * Quick health check — returns true if the underlying provider
   * (SMTP, Firebase, Twilio, etc.) is reachable.
   */
  isHealthy(): Promise<boolean>;
}

// ---------------------------------------------------------------------------
// Abstract Notification Factory
// ---------------------------------------------------------------------------

/**
 * Contract for any concrete NotificationFactory.
 *
 * Concrete implementations:
 *   - ProductionNotificationFactory  (real adapters: SendGrid, Firebase, Twilio)
 *   - InMemoryNotificationFactory    (no-op / testing)
 *   - LoggingNotificationFactory     (console-only for local dev)
 *
 * The Application layer only ever imports this interface — never the concrete
 * classes — satisfying the Dependency Inversion Principle.
 */
export interface INotificationFactory {
  /**
   * Create a handler for the given notification channel.
   *
   * @param channel - Which delivery channel to produce.
   * @throws {UnsupportedChannelError} if the channel is not available in
   *         the current environment.
   */
  createChannel(channel: NotificationChannel): INotificationChannel;

  /**
   * Convenience: create all available channels at once.
   * Useful when bootstrapping the Observer Subject in the DI container.
   */
  createAllChannels(): INotificationChannel[];
}

/**
 * Console Notification Adapters — Infrastructure Layer
 *
 * Concrete implementations of INotificationChannel for local development.
 * Each adapter logs a formatted, human-readable notification to the console
 * using the Singleton Logger instead of calling real external services.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * OCP: These classes can be swapped for real adapters (SendGrid, Firebase,
 *      Twilio) in the DI container without touching any application-layer code.
 * SRP: Each adapter handles exactly one channel's formatting and delivery.
 * ──────────────────────────────────────────────────────────────────────────
 *
 * Output format example:
 *   [EMAIL] ──────────────────────────────────────────
 *   To     : ahmet@university.edu.tr
 *   Subject: [EXAM] Dönem Sonu Sınavı Duyurusu
 *   Body   : Dönem sonu sınavları 15 Haziran'da başlayacaktır...
 *   Sent at: 2026-06-04T13:00:00.000Z
 *   ──────────────────────────────────────────────────
 */

import type {
  INotificationChannel,
  INotificationResult,
  NotificationChannel,
} from '@/application/factories/notification-factory.interface';
import type { IAnnouncement } from '@/domain/entities/announcement.entity';
import type { IUser } from '@/domain/entities/user.entity';
import { Logger } from '@/infrastructure/logger/logger';

const DIVIDER = '─'.repeat(52);

// ── Shared result helper ────────────────────────────────────────────────────

function ok(channel: NotificationChannel): INotificationResult {
  return {
    channel,
    success:    true,
    externalId: `console-${channel}-${Date.now()}`,
    attemptedAt: new Date(),
  };
}

// ── Email Adapter ───────────────────────────────────────────────────────────

export class ConsoleEmailAdapter implements INotificationChannel {
  readonly channel: NotificationChannel = 'EMAIL';
  private readonly logger = Logger.getInstance('EmailAdapter');

  async send(announcement: IAnnouncement, recipients: IUser[]): Promise<INotificationResult> {
    const subject = `[${announcement.type}] ${announcement.title}`;
    const preview = announcement.content.slice(0, 120);

    for (const user of recipients) {
      this.logger.info(
        '\n' +
        `[EMAIL] ${DIVIDER}\n` +
        `  To      : ${user.name} <${user.email}>\n` +
        `  Subject : ${subject}\n` +
        `  Body    : ${preview}${announcement.content.length > 120 ? '…' : ''}\n` +
        `  Priority: ${announcement.priority}\n` +
        `  Sent at : ${new Date().toISOString()}\n` +
        `${DIVIDER}`,
      );
    }

    return ok('EMAIL');
  }

  async isHealthy(): Promise<boolean> { return true; }
}

// ── SMS Adapter ─────────────────────────────────────────────────────────────

export class ConsoleSmsAdapter implements INotificationChannel {
  readonly channel: NotificationChannel = 'SMS';
  private readonly logger = Logger.getInstance('SmsAdapter');

  /** SMS messages must be ≤ 160 chars in real implementations. */
  private buildSmsBody(announcement: IAnnouncement): string {
    const raw = `[${announcement.type}] ${announcement.title}: ${announcement.content}`;
    return raw.length > 160 ? raw.slice(0, 157) + '...' : raw;
  }

  async send(announcement: IAnnouncement, recipients: IUser[]): Promise<INotificationResult> {
    const body = this.buildSmsBody(announcement);

    for (const user of recipients) {
      this.logger.info(
        '\n' +
        `[SMS] ${DIVIDER}\n` +
        `  To      : ${user.name} (${user.institutionId ?? 'N/A'})\n` +
        `  Message : ${body}\n` +
        `  Chars   : ${body.length}/160\n` +
        `  Sent at : ${new Date().toISOString()}\n` +
        `${DIVIDER}`,
      );
    }

    return ok('SMS');
  }

  async isHealthy(): Promise<boolean> { return true; }
}

// ── Push Notification Adapter ───────────────────────────────────────────────

export class ConsolePushAdapter implements INotificationChannel {
  readonly channel: NotificationChannel = 'PUSH';
  private readonly logger = Logger.getInstance('PushAdapter');

  async send(announcement: IAnnouncement, recipients: IUser[]): Promise<INotificationResult> {
    const title   = `🔔 ${announcement.title}`;
    const body    = announcement.content.slice(0, 100);
    const urgency = announcement.priority === 'CRITICAL' ? '🚨 URGENT' : announcement.priority;

    this.logger.info(
      '\n' +
      `[PUSH] ${DIVIDER}\n` +
      `  Title     : ${title}\n` +
      `  Body      : ${body}${announcement.content.length > 100 ? '…' : ''}\n` +
      `  Priority  : ${urgency}\n` +
      `  Type      : ${announcement.type}\n` +
      `  Recipients: ${recipients.length} user(s) → [${recipients.map((u) => u.name).join(', ')}]\n` +
      `  Sent at   : ${new Date().toISOString()}\n` +
      `${DIVIDER}`,
    );

    return ok('PUSH');
  }

  async isHealthy(): Promise<boolean> { return true; }
}

// ── In-App Notification Adapter ─────────────────────────────────────────────

export class ConsoleInAppAdapter implements INotificationChannel {
  readonly channel: NotificationChannel = 'IN_APP';
  private readonly logger = Logger.getInstance('InAppAdapter');

  async send(announcement: IAnnouncement, recipients: IUser[]): Promise<INotificationResult> {
    this.logger.info(
      '\n' +
      `[IN-APP] ${DIVIDER}\n` +
      `  Announcement : ${announcement.id}\n` +
      `  Title        : ${announcement.title}\n` +
      `  Target       : ${announcement.targetAudience}\n` +
      `  Recipients   : ${recipients.length}\n` +
      `  Queued at    : ${new Date().toISOString()}\n` +
      `${DIVIDER}`,
    );

    return ok('IN_APP');
  }

  async isHealthy(): Promise<boolean> { return true; }
}

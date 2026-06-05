/**
 * Concrete Notification Factory — Application Layer
 *
 * Implements INotificationFactory: produces INotificationChannel adapters.
 *
 * At this stage each channel is a stub adapter that:
 *   - Logs its action via the Singleton Logger.
 *   - Returns a successful INotificationResult.
 *   - Can be swapped for real adapters (SendGrid, Firebase, Twilio) in Faz 4
 *     without changing a single line of use-case or observer code (OCP).
 *
 * Factory Pattern: the use cases never instantiate channel classes directly —
 * they ask the factory for a channel. The factory decides which concrete
 * class to return, enabling easy substitution per environment.
 */

import type {
  INotificationFactory,
  INotificationChannel,
  INotificationResult,
  NotificationChannel,
} from '@/application/factories/notification-factory.interface';
import type { IAnnouncement } from '@/domain/entities/announcement.entity';
import type { IUser } from '@/domain/entities/user.entity';
import { Logger } from '@/infrastructure/logger/logger';

const logger = Logger.getInstance('NotificationFactory');

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

function buildResult(
  channel: NotificationChannel,
  success: boolean,
  errorMessage?: string,
): INotificationResult {
  return {
    channel,
    success,
    externalId: success ? `stub-${Date.now()}` : undefined,
    errorMessage,
    attemptedAt: new Date(),
  };
}

function translateRole(role: string): string {
  switch (role) {
    case 'STUDENT': return 'Öğrenci';
    case 'TEACHER': return 'Öğretmen';
    case 'ADMIN':   return 'Yönetici';
    default:        return role;
  }
}

// ---------------------------------------------------------------------------
// Email Channel Stub Adapter
// ---------------------------------------------------------------------------

export class EmailNotification implements INotificationChannel {
  readonly channel: NotificationChannel = 'EMAIL';

  async send(announcement: IAnnouncement, recipients: IUser[]): Promise<INotificationResult> {
    for (const user of recipients) {
      const roleTr = translateRole(user.role);
      console.log(`[E-POSTA] -> ${roleTr} (${user.email}): ${announcement.title} duyurusu eklendi.`);
    }
    return buildResult('EMAIL', true);
  }

  async isHealthy(): Promise<boolean> {
    return true;
  }
}

// ---------------------------------------------------------------------------
// SMS Channel Stub Adapter
// ---------------------------------------------------------------------------

export class SMSNotification implements INotificationChannel {
  readonly channel: NotificationChannel = 'SMS';

  async send(announcement: IAnnouncement, recipients: IUser[]): Promise<INotificationResult> {
    for (const user of recipients) {
      const roleTr = translateRole(user.role);
      console.log(`[SMS] -> ${roleTr} (${user.email}): ${announcement.title} duyurusu eklendi.`);
    }
    return buildResult('SMS', true);
  }

  async isHealthy(): Promise<boolean> {
    return true;
  }
}

// ---------------------------------------------------------------------------
// Push Notification Channel Stub Adapter
// ---------------------------------------------------------------------------

export class PushNotification implements INotificationChannel {
  readonly channel: NotificationChannel = 'PUSH';

  async send(announcement: IAnnouncement, recipients: IUser[]): Promise<INotificationResult> {
    for (const user of recipients) {
      const roleTr = translateRole(user.role);
      console.log(`[MOBİL] -> ${roleTr} (${user.email}): ${announcement.title} duyurusu eklendi.`);
    }
    return buildResult('PUSH', true);
  }

  async isHealthy(): Promise<boolean> {
    return true;
  }
}

// ---------------------------------------------------------------------------
// Concrete Notification Factory
// ---------------------------------------------------------------------------

export class NotificationFactory implements INotificationFactory {
  createChannel(channel: NotificationChannel): INotificationChannel {
    switch (channel) {
      case 'EMAIL':  return new EmailNotification();
      case 'SMS':    return new SMSNotification();
      case 'PUSH':   return new PushNotification();
      default: {
        // Fallback for IN_APP or others, returning a simple mock if needed,
        // but strictly returning the required ones.
        return {
          channel,
          send: async () => buildResult(channel, true),
          isHealthy: async () => true,
        };
      }
    }
  }

  createAllChannels(): INotificationChannel[] {
    return [
      new EmailNotification(),
      new SMSNotification(),
      new PushNotification(),
    ];
  }
}

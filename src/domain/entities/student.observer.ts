/**
 * Student Observer — Domain Entities Layer
 *
 * Implements IAnnouncementObserver (IObserver<IAnnouncement>).
 * Reacts to new announcements by dispatching notifications through whichever
 * channels the student has enabled in their preferences.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * Architectural note:
 *   This observer lives in the domain/entities folder (as requested) but
 *   it depends on INotificationFactory (application layer) via constructor
 *   injection. The dependency flows domain → application INTERFACE only —
 *   the concrete factory class is never imported here, so the Dependency
 *   Inversion Principle is still satisfied. In stricter architectures this
 *   observer would be placed in application/services.
 * ──────────────────────────────────────────────────────────────────────────
 *
 * SRP: Only handles notification dispatching for students.
 * OCP: Add/remove channels without touching this class.
 */

import type { IAnnouncementObserver } from '@/domain/interfaces/observer.interface';
import type { IAnnouncement } from '@/domain/entities/announcement.entity';
import type { IUser } from '@/domain/entities/user.entity';
import type { INotificationFactory } from '@/application/factories/notification-factory.interface';
import { Logger } from '@/infrastructure/logger/logger';

const logger = Logger.getInstance('StudentObserver');

export class StudentObserver implements IAnnouncementObserver {
  /**
   * @param students        - The list of student users managed by this observer.
   * @param notificationFactory - Injected factory; produces channel adapters.
   */
  constructor(
    private readonly students: IUser[],
    private readonly notificationFactory: INotificationFactory,
  ) {}

  /**
   * Called by NotificationCenter when a new announcement is published.
   *
   * Steps:
   *  1. Filter students whose role audience matches (or is ALL).
   *  2. For each enabled channel in each student's preferences, dispatch.
   *  3. Log results.
   */
  public async update(announcement: IAnnouncement): Promise<void> {
    logger.info('StudentObserver triggered.', {
      announcementId: announcement.id,
      type:           announcement.type,
      targetAudience: announcement.targetAudience,
    });

    // Resolve recipients: students only receive ALL or STUDENT-targeted announcements
    const targeted = announcement.targetAudience;
    const recipients = this.students.filter(
      (s) => s.isActive && (targeted === 'ALL' || targeted === 'STUDENT'),
    );

    if (recipients.length === 0) {
      logger.debug('No active students in target audience — skipping.', {
        announcementId: announcement.id,
      });
      return;
    }

    // Dispatch through each enabled channel
    const channelMap = {
      push:  'PUSH',
      email: 'EMAIL',
      sms:   'SMS',
    } as const;

    for (const [prefKey, channelName] of Object.entries(channelMap) as [
      keyof typeof channelMap,
      'PUSH' | 'EMAIL' | 'SMS',
    ][]) {
      // Collect students who have this channel enabled
      const channelRecipients = recipients.filter(
        (s) => s.notificationPreferences[prefKey].enabled,
      );

      if (channelRecipients.length === 0) continue;

      const channel = this.notificationFactory.createChannel(channelName);
      const result  = await channel.send(announcement, channelRecipients);

      logger.info(`StudentObserver — channel result.`, {
        channel:        channelName,
        announcementId: announcement.id,
        success:        result.success,
        recipientCount: channelRecipients.length,
        externalId:     result.externalId,
      });
    }
  }
}

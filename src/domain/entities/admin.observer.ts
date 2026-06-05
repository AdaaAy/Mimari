/**
 * Admin Observer — Domain Entities Layer
 *
 * Implements IAnnouncementObserver (IObserver<IAnnouncement>).
 * Reacts to new announcements by dispatching notifications through whichever
 * channels the admin has enabled in their preferences.
 *
 * SRP: Only handles notification dispatching for admins.
 */

import type { IAnnouncementObserver } from '@/domain/interfaces/observer.interface';
import type { IAnnouncement } from '@/domain/entities/announcement.entity';
import type { IUser } from '@/domain/entities/user.entity';
import type { INotificationFactory } from '@/application/factories/notification-factory.interface';
import { Logger } from '@/infrastructure/logger/logger';

const logger = Logger.getInstance('AdminObserver');

export class AdminObserver implements IAnnouncementObserver {
  constructor(
    private readonly admins: IUser[],
    private readonly notificationFactory: INotificationFactory,
  ) {}

  public async update(announcement: IAnnouncement): Promise<void> {
    logger.info('AdminObserver triggered.', {
      announcementId: announcement.id,
      type:           announcement.type,
      targetAudience: announcement.targetAudience,
    });

    const targeted = announcement.targetAudience;
    // Admins receive ALL or ADMIN-targeted announcements
    const recipients = this.admins.filter(
      (a) => a.isActive && (targeted === 'ALL' || targeted === 'ADMIN'),
    );

    if (recipients.length === 0) {
      logger.debug('No active admins in target audience — skipping.', {
        announcementId: announcement.id,
      });
      return;
    }

    const channelMap = {
      push:  'PUSH',
      email: 'EMAIL',
      sms:   'SMS',
    } as const;

    for (const [prefKey, channelName] of Object.entries(channelMap) as [
      keyof typeof channelMap,
      'PUSH' | 'EMAIL' | 'SMS',
    ][]) {
      const channelRecipients = recipients.filter(
        (a) => a.notificationPreferences[prefKey].enabled,
      );

      if (channelRecipients.length === 0) continue;

      const channel = this.notificationFactory.createChannel(channelName);
      const result  = await channel.send(announcement, channelRecipients);

      logger.info(`AdminObserver — channel result.`, {
        channel:        channelName,
        announcementId: announcement.id,
        success:        result.success,
        recipientCount: channelRecipients.length,
        externalId:     result.externalId,
      });
    }
  }
}

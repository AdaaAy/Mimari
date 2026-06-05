/**
 * Teacher Observer — Domain Entities Layer
 *
 * Implements IAnnouncementObserver (IObserver<IAnnouncement>).
 * Reacts to new announcements by dispatching notifications through whichever
 * channels the teacher has enabled in their preferences.
 *
 * Mirror of StudentObserver with teacher-specific audience filtering.
 * Kept as a separate class (SRP) so that teacher-specific rules (e.g.,
 * "teachers always receive EXAM announcements regardless of preference")
 * can be added here without affecting the student observer.
 */

import type { IAnnouncementObserver } from '@/domain/interfaces/observer.interface';
import type { IAnnouncement } from '@/domain/entities/announcement.entity';
import type { IUser } from '@/domain/entities/user.entity';
import type { INotificationFactory } from '@/application/factories/notification-factory.interface';
import { Logger } from '@/infrastructure/logger/logger';

const logger = Logger.getInstance('TeacherObserver');

export class TeacherObserver implements IAnnouncementObserver {
  /**
   * @param teachers            - The list of teacher users managed by this observer.
   * @param notificationFactory - Injected factory; produces channel adapters.
   */
  constructor(
    private readonly teachers: IUser[],
    private readonly notificationFactory: INotificationFactory,
  ) {}

  /**
   * Called by NotificationCenter when a new announcement is published.
   *
   * Business rule unique to teachers:
   *   EXAM and SCHOLARSHIP announcements are always delivered via at least
   *   one channel, even if the teacher has disabled all preferences
   *   (opt-out override for high-priority types).
   */
  public async update(announcement: IAnnouncement): Promise<void> {
    logger.info('TeacherObserver triggered.', {
      announcementId: announcement.id,
      type:           announcement.type,
      priority:       announcement.priority,
      targetAudience: announcement.targetAudience,
    });

    const targeted  = announcement.targetAudience;
    const isHighPriority =
      announcement.type === 'EXAM' || announcement.type === 'SCHOLARSHIP';

    const recipients = this.teachers.filter(
      (t) =>
        t.isActive &&
        (targeted === 'ALL' || targeted === 'TEACHER'),
    );

    if (recipients.length === 0) {
      logger.debug('No active teachers in target audience — skipping.', {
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
      const channelRecipients = recipients.filter((t) => {
        const pref = t.notificationPreferences[prefKey];
        // Override: high-priority types always go through at least EMAIL
        if (isHighPriority && channelName === 'EMAIL') return true;
        return pref.enabled;
      });

      if (channelRecipients.length === 0) continue;

      const channel = this.notificationFactory.createChannel(channelName);
      const result  = await channel.send(announcement, channelRecipients);

      logger.info('TeacherObserver — channel result.', {
        channel:        channelName,
        announcementId: announcement.id,
        success:        result.success,
        recipientCount: channelRecipients.length,
        highPriority:   isHighPriority,
        externalId:     result.externalId,
      });
    }
  }
}

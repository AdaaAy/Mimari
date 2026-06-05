/**
 * Announcement Domain Entity
 *
 * Pure TypeScript — zero framework/ORM dependencies.
 * Defines the canonical shape of an "Announcement" within the domain.
 *
 * SOLID compliance:
 *   - SRP: This file owns ONLY the Announcement shape and its enum.
 *   - OCP: New types are added to AnnouncementType without touching existing code.
 *   - ISP: IAnnouncementSummary provides a lightweight projection for list views.
 */

// ---------------------------------------------------------------------------
// Announcement Type — Open/Closed-friendly enum alternative
// ---------------------------------------------------------------------------

/**
 * Discriminant that determines how an announcement is categorised and rendered.
 *
 * Extend by adding new members here — no existing use-site needs to change
 * as long as exhaustive switch statements are updated accordingly.
 */
export type AnnouncementType =
  | 'EXAM'        // Sınav duyurusu
  | 'EVENT'       // Etkinlik / seminer
  | 'FOOD_MENU'   // Günlük yemek listesi
  | 'LIBRARY'     // Kütüphane duyurusu
  | 'GENERAL'     // Genel kampüs duyurusu
  | 'TRANSPORT'   // Servis / ulaşım
  | 'SCHOLARSHIP'; // Burs ve destek

// ---------------------------------------------------------------------------
// Priority level — controls notification urgency
// ---------------------------------------------------------------------------

export type AnnouncementPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

// ---------------------------------------------------------------------------
// Target audience
// ---------------------------------------------------------------------------

export type AudienceRole = 'STUDENT' | 'TEACHER' | 'ADMIN' | 'ALL';

// ---------------------------------------------------------------------------
// Core Announcement interface
// ---------------------------------------------------------------------------

/**
 * The full, canonical Announcement entity as understood by the domain.
 * Infrastructure layers (Prisma) MUST map their models TO this interface —
 * never the other way around.
 */
export interface IAnnouncement {
  /** Unique identifier (UUID v4). */
  readonly id: string;

  /** Short, human-readable title. Max 120 characters. */
  readonly title: string;

  /** Full announcement body. Supports plain text or Markdown. */
  readonly content: string;

  /** Category that drives display logic and notification routing. */
  readonly type: AnnouncementType;

  /** Urgency level used by the notification strategy. */
  readonly priority: AnnouncementPriority;

  /** The target audience for this announcement. */
  readonly targetAudience: AudienceRole;

  /** ISO-8601 datetime when the announcement was created. */
  readonly createdAt: Date;

  /** ISO-8601 datetime when the announcement becomes visible to users. */
  readonly publishedAt: Date;

  /**
   * Optional expiry date — after this point the announcement is archived.
   * Undefined means "no expiry".
   */
  readonly expiresAt?: Date;

  /** ID of the User (author) who created this announcement. */
  readonly authorId: string;

  /** Whether the announcement is currently visible. */
  readonly isActive: boolean;

  /** Optional URL to an attachment or related resource. */
  readonly attachmentUrl?: string;
}

// ---------------------------------------------------------------------------
// Lightweight summary projection (for list / notification previews)
// ---------------------------------------------------------------------------

/**
 * A reduced view of an Announcement used in list views and notification
 * payloads — avoids passing the heavy `content` field everywhere.
 *
 * ISP: consumers that only need summary data depend on this interface,
 * not on the full IAnnouncement.
 */
export interface IAnnouncementSummary {
  readonly id: string;
  readonly title: string;
  readonly type: AnnouncementType;
  readonly priority: AnnouncementPriority;
  readonly publishedAt: Date;
  readonly isActive: boolean;
}

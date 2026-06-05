/**
 * Prisma Announcement Repository — Infrastructure Layer
 *
 * Implements IAnnouncementRepository using Prisma ORM.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * Anti-corruption Layer / Mapping:
 *   Prisma returns its own model type (Announcement from generated client).
 *   This file is the ONLY place where Prisma ↔ Domain mapping happens.
 *   Use cases and observers NEVER see raw Prisma models — they always
 *   receive IAnnouncement domain entities.
 *
 * SOLID:
 *   SRP  — Only maps + persists Announcements; no business logic.
 *   LSP  — Fully substitutable for any other IAnnouncementRepository.
 *   DIP  — Use cases hold IAnnouncementRepository; only the DI container
 *           imports this concrete class.
 * ──────────────────────────────────────────────────────────────────────────
 */

import type { PrismaClient, Announcement as PrismaAnnouncement } from '@/generated/prisma/client';
import type {
  IAnnouncementRepository,
  AnnouncementFilters,
  PaginatedResult,
} from '@/domain/repositories/announcement.repository.interface';
import type { IAnnouncement, AnnouncementType, AnnouncementPriority, AudienceRole } from '@/domain/entities/announcement.entity';
import { Logger } from '@/infrastructure/logger/logger';

const logger = Logger.getInstance('PrismaAnnouncementRepository');

// ── Domain ↔ Prisma mapper (pure functions, no side-effects) ───────────────

/**
 * Maps a raw Prisma Announcement row to the domain IAnnouncement entity.
 * This is the Anti-Corruption Layer boundary.
 */
function toDomain(row: PrismaAnnouncement): IAnnouncement {
  return Object.freeze({
    id:             row.id,
    title:          row.title,
    content:        row.content,
    type:           row.type         as AnnouncementType,
    priority:       row.priority     as AnnouncementPriority,
    targetAudience: row.targetAudience as AudienceRole,
    isActive:       row.isActive,
    createdAt:      row.createdAt,
    publishedAt:    row.publishedAt,
    expiresAt:      row.expiresAt    ?? undefined,
    attachmentUrl:  row.attachmentUrl ?? undefined,
    authorId:       row.authorId,
  });
}

// ── Repository Implementation ───────────────────────────────────────────────

export class PrismaAnnouncementRepository implements IAnnouncementRepository {

  constructor(private readonly db: PrismaClient) {}

  // ── save (upsert) ─────────────────────────────────────────────────────

  async save(announcement: IAnnouncement): Promise<IAnnouncement> {
    logger.debug('Upserting announcement.', { id: announcement.id });

    const row = await this.db.announcement.upsert({
      where:  { id: announcement.id },
      create: {
        id:             announcement.id,
        title:          announcement.title,
        content:        announcement.content,
        type:           announcement.type,
        priority:       announcement.priority,
        targetAudience: announcement.targetAudience,
        isActive:       announcement.isActive,
        createdAt:      announcement.createdAt,
        publishedAt:    announcement.publishedAt,
        expiresAt:      announcement.expiresAt,
        attachmentUrl:  announcement.attachmentUrl,
        author:         { connect: { id: announcement.authorId } },
      },
      update: {
        title:          announcement.title,
        content:        announcement.content,
        type:           announcement.type,
        priority:       announcement.priority,
        targetAudience: announcement.targetAudience,
        isActive:       announcement.isActive,
        publishedAt:    announcement.publishedAt,
        expiresAt:      announcement.expiresAt,
        attachmentUrl:  announcement.attachmentUrl,
      },
    });

    logger.info('Announcement upserted.', { id: row.id });
    return toDomain(row);
  }

  // ── findById ──────────────────────────────────────────────────────────

  async findById(id: string): Promise<IAnnouncement | null> {
    const row = await this.db.announcement.findUnique({ where: { id } });
    if (!row) {
      logger.debug('Announcement not found.', { id });
      return null;
    }
    return toDomain(row);
  }

  // ── findAll (paginated + filtered) ────────────────────────────────────

  async findAll(filters?: AnnouncementFilters): Promise<PaginatedResult<IAnnouncement>> {
    const page     = filters?.page     ?? 0;
    const pageSize = filters?.pageSize ?? 20;
    const skip     = page * pageSize;

    const where = {
      ...(filters?.activeOnly    ? { isActive: true }            : {}),
      ...(filters?.targetAudience ? { targetAudience: filters.targetAudience } : {}),
      ...(filters?.types?.length  ? { type: { in: filters.types } }             : {}),
    };

    const [rows, total] = await Promise.all([
      this.db.announcement.findMany({
        where,
        skip,
        take:    pageSize,
        orderBy: { publishedAt: 'desc' },
      }),
      this.db.announcement.count({ where }),
    ]);

    logger.debug('findAll executed.', { total, page, pageSize });

    return {
      data:       rows.map(toDomain),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  // ── findByAuthor ──────────────────────────────────────────────────────

  async findByAuthor(authorId: string): Promise<IAnnouncement[]> {
    const rows = await this.db.announcement.findMany({
      where:   { authorId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toDomain);
  }

  // ── deactivate (soft-delete) ──────────────────────────────────────────

  async deactivate(id: string): Promise<boolean> {
    try {
      await this.db.announcement.update({
        where: { id },
        data:  { isActive: false },
      });
      logger.info('Announcement deactivated.', { id });
      return true;
    } catch {
      logger.warn('Deactivate failed — not found.', { id });
      return false;
    }
  }

  // ── delete (hard delete) ──────────────────────────────────────────────

  async delete(id: string): Promise<boolean> {
    try {
      await this.db.announcement.delete({ where: { id } });
      logger.info('Announcement hard-deleted.', { id });
      return true;
    } catch {
      logger.warn('Delete failed — not found.', { id });
      return false;
    }
  }
}

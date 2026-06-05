/**
 * Announcement Route Handler — Presentation Layer
 *
 * GET  /api/announcements  → Paginated announcement list
 * POST /api/announcements  → Publish a new announcement
 *
 * This handler is intentionally "dumb":
 *   - Parse request → call Use Case → return response.
 *   - Zero business logic lives here.
 *   - All orchestration is in PublishAnnouncementUseCase via the DI container.
 *
 * Next.js 16 notes:
 *   - Route Handlers use native Web Request/Response APIs.
 *   - No caching on POST (default behaviour — no `export const dynamic` needed).
 *   - GET uses 'force-dynamic' because it reads fresh DB data each request.
 */

import { NextRequest } from 'next/server';
import { container }   from '@/infrastructure/di/container';
import type { AnnouncementType, AnnouncementPriority, AudienceRole } from '@/domain/entities/announcement.entity';

export const dynamic = 'force-dynamic';

// ── GET — list announcements ─────────────────────────────────────────────

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const page      = Number(searchParams.get('page')     ?? '0');
    const pageSize  = Number(searchParams.get('pageSize') ?? '20');
    const typeParam = searchParams.get('type') as AnnouncementType | null;
    const activeOnly = searchParams.get('activeOnly') !== 'false';

    const result = await container.announcementRepository.findAll({
      page,
      pageSize,
      activeOnly,
      types: typeParam ? [typeParam] : undefined,
    });

    return Response.json(result, { status: 200 });
  } catch (error) {
    console.error('[GET /api/announcements]', error);
    return Response.json(
      { error: 'Failed to fetch announcements.' },
      { status: 500 },
    );
  }
}

// ── POST — publish announcement ──────────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as Record<string, unknown>;

    // ── Input validation (presentation boundary guard) ──────────────────
    const required = ['title', 'content', 'type', 'priority', 'targetAudience', 'authorId'];
    const missing  = required.filter((k) => !body[k]);

    if (missing.length > 0) {
      return Response.json(
        { error: `Missing required fields: ${missing.join(', ')}` },
        { status: 400 },
      );
    }

    // ── Delegate entirely to the Use Case (no business logic here) ───────
    const output = await container.publishAnnouncementUseCase.execute({
      title:          String(body['title']),
      content:        String(body['content']),
      type:           body['type']           as AnnouncementType,
      priority:       body['priority']       as AnnouncementPriority,
      targetAudience: body['targetAudience'] as AudienceRole,
      authorId:       String(body['authorId']),
      publishedAt:    body['publishedAt'] ? new Date(String(body['publishedAt'])) : new Date(),
      expiresAt:      body['expiresAt']   ? new Date(String(body['expiresAt']))   : undefined,
      attachmentUrl:  body['attachmentUrl'] ? String(body['attachmentUrl'])        : undefined,
    });

    return Response.json(
      {
        announcement:      output.announcement,
        notifiedObservers: output.notifiedObservers,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error('[POST /api/announcements]', error);
    const message = error instanceof Error ? error.message : 'Unexpected error.';
    return Response.json({ error: message }, { status: 500 });
  }
}

'use server';

/**
 * Announcement Server Actions — Presentation Layer
 *
 * Server Actions run on the server in response to form submissions.
 * They are the cleanest path for form → use-case integration in Next.js 16.
 *
 * Pattern:
 *   1. Extract FormData fields (presentation boundary).
 *   2. Call the use case via container (all business logic there).
 *   3. Return a typed ActionResult for the Client Component to display.
 *
 * Why Server Actions over API Routes for forms?
 *   - No fetch() boilerplate in the client.
 *   - Works without JavaScript (progressive enhancement).
 *   - Automatic revalidation via revalidatePath.
 *   - Smaller client bundle.
 */

import { revalidatePath }  from 'next/cache';
import { container }       from '@/infrastructure/di/container';
import type { AnnouncementType, AnnouncementPriority, AudienceRole } from '@/domain/entities/announcement.entity';

// ── Action result shape ──────────────────────────────────────────────────

export interface ActionResult {
  success: boolean;
  message: string;
  data?: {
    id:               string;
    title:            string;
    notifiedObservers: number;
  };
}

// ── publishAnnouncementAction ─────────────────────────────────────────────

/**
 * Handles "New Announcement" form submission.
 * Used with `useActionState` in the admin Client Component.
 *
 * @param _prevState - Previous state (required by useActionState signature).
 * @param formData   - Native FormData from the <form> element.
 */
export async function publishAnnouncementAction(
  _prevState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  // ── 1. Extract and validate at the presentation boundary ──────────────
  const title          = formData.get('title')?.toString().trim()          ?? '';
  const content        = formData.get('content')?.toString().trim()        ?? '';
  const type           = formData.get('type')?.toString()                  ?? '';
  const priority       = formData.get('priority')?.toString()              ?? '';
  const targetAudience = formData.get('targetAudience')?.toString()        ?? '';
  const authorId       = formData.get('authorId')?.toString().trim() || 'system'; // Boş string gelirse 'system' kullan
  const expiresAtRaw   = formData.get('expiresAt')?.toString()       || '';

  if (!title || !content || !type || !priority || !targetAudience) {
    return { success: false, message: '❌ Lütfen tüm zorunlu alanları doldurun.' };
  }

  // ── 2. Delegate entirely to the Use Case ──────────────────────────────
  try {
    const output = await container.publishAnnouncementUseCase.execute({
      title,
      content,
      type:           type           as AnnouncementType,
      priority:       priority       as AnnouncementPriority,
      targetAudience: targetAudience as AudienceRole,
      authorId,
      publishedAt:    new Date(),
      expiresAt:      expiresAtRaw ? new Date(expiresAtRaw) : undefined,
    });

    // ── 3. Revalidate the home page so the list reflects the new entry ──
    revalidatePath('/');

    return {
      success: true,
      message: `✅ "${output.announcement.title}" duyurusu başarıyla yayınlandı!`,
      data: {
        id:                output.announcement.id,
        title:             output.announcement.title,
        notifiedObservers: output.notifiedObservers,
      },
    };
  } catch (err) {
    let rawMessage = err instanceof Error ? err.message : 'Beklenmeyen bir hata oluştu.';
    let friendlyMessage = 'Veritabanı veya sistem hatası oluştu.';

    // Gelişmiş hata çevirileri (Kullanıcı dostu)
    if (rawMessage.includes("No 'User' record") || rawMessage.includes("Foreign key constraint")) {
      friendlyMessage = 'Duyuruyu eklemeye çalıştığınız kullanıcı (yazar) sistemde bulunamadı.';
    } else if (rawMessage.includes('title is required')) {
      friendlyMessage = 'Duyuru başlığı boş bırakılamaz.';
    } else if (rawMessage.includes('title must not exceed')) {
      friendlyMessage = 'Duyuru başlığı 120 karakterden uzun olamaz.';
    } else if (rawMessage.includes('content is required')) {
      friendlyMessage = 'Duyuru içeriği boş bırakılamaz.';
    } else if (rawMessage.includes('expiresAt must be after')) {
      friendlyMessage = 'Bitiş tarihi, yayınlanma tarihinden daha ileri bir zaman olmalıdır.';
    }

    return { success: false, message: `❌ İşlem başarısız: ${friendlyMessage}` };
  }
}

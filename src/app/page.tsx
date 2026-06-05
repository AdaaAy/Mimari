/**
 * Home Page — Presentation Layer (Server Component)
 *
 * Fetches announcements directly from the repository via the DI container.
 * No client-side JS needed for this page — it renders on the server.
 *
 * Why use the repository here instead of the use case?
 *   Read-only list fetching doesn't need the publish orchestration.
 *   In Faz 6, a GetAnnouncementsUseCase can wrap this logic if
 *   additional business rules (e.g. access control, expiry filtering) are needed.
 *
 * Next.js 16 note:
 *   Server Components can be async — await DB calls directly.
 *   No useEffect, no useState, no client bundle for this page.
 */

import type { Metadata } from 'next';
import Link from 'next/link';
import type { IAnnouncement, AnnouncementType } from '@/domain/entities/announcement.entity';
import { container } from '@/infrastructure/di/container';

export const metadata: Metadata = {
  title: 'Kampüs Duyuruları — Akıllı Kampüs Bildirim Sistemi',
  description: 'Üniversite kampüsüne ait güncel sınav, etkinlik, yemek ve kütüphane duyuruları.',
};

// ── Type badge config ────────────────────────────────────────────────────

const TYPE_CONFIG: Record<AnnouncementType, { emoji: string; label: string; border: string; badge: string; glow: string }> = {
  EXAM:        { emoji: '📝', label: 'Sınav',      border: 'border-red-500/30',    badge: 'bg-red-500/15 text-red-300 border-red-500/25',    glow: 'shadow-red-500/5' },
  EVENT:       { emoji: '🎉', label: 'Etkinlik',   border: 'border-blue-500/30',   badge: 'bg-blue-500/15 text-blue-300 border-blue-500/25',   glow: 'shadow-blue-500/5' },
  FOOD_MENU:   { emoji: '🍽️', label: 'Yemek',      border: 'border-green-500/30',  badge: 'bg-green-500/15 text-green-300 border-green-500/25',  glow: 'shadow-green-500/5' },
  LIBRARY:     { emoji: '📚', label: 'Kütüphane',  border: 'border-purple-500/30', badge: 'bg-purple-500/15 text-purple-300 border-purple-500/25', glow: 'shadow-purple-500/5' },
  GENERAL:     { emoji: '📢', label: 'Genel',      border: 'border-yellow-500/30', badge: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/25', glow: 'shadow-yellow-500/5' },
  TRANSPORT:   { emoji: '🚌', label: 'Servis',     border: 'border-orange-500/30', badge: 'bg-orange-500/15 text-orange-300 border-orange-500/25', glow: 'shadow-orange-500/5' },
  SCHOLARSHIP: { emoji: '🎓', label: 'Burs',       border: 'border-pink-500/30',   badge: 'bg-pink-500/15 text-pink-300 border-pink-500/25',   glow: 'shadow-pink-500/5' },
};

const PRIORITY_DOT: Record<string, string> = {
  LOW:      'bg-slate-400',
  MEDIUM:   'bg-yellow-400',
  HIGH:     'bg-orange-400',
  CRITICAL: 'bg-red-500 animate-pulse',
};

// ── Sub-components ────────────────────────────────────────────────────────

function AnnouncementCard({ ann }: { ann: IAnnouncement }) {
  const cfg = TYPE_CONFIG[ann.type];

  return (
    <article
      className={`group relative bg-slate-900/60 hover:bg-slate-900/80 border ${cfg.border} rounded-2xl p-6 shadow-lg ${cfg.glow} backdrop-blur transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5`}
    >
      {/* Top row */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium ${cfg.badge}`}>
            <span>{cfg.emoji}</span>
            {cfg.label}
          </span>
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium bg-slate-800/60 border-slate-700/40 text-slate-400`}>
            <span className={`w-1.5 h-1.5 rounded-full ${PRIORITY_DOT[ann.priority]}`} />
            {ann.priority}
          </span>
        </div>
        <time className="text-xs text-slate-500 shrink-0 mt-1">
          {new Date(ann.publishedAt).toLocaleDateString('tr-TR', {
            day:   '2-digit',
            month: 'long',
            year:  'numeric',
          })}
        </time>
      </div>

      {/* Title */}
      <h2 className="text-base font-semibold text-slate-100 leading-snug mb-2 group-hover:text-white transition-colors">
        {ann.title}
      </h2>

      {/* Content preview */}
      <p className="text-sm text-slate-400 leading-relaxed line-clamp-3">
        {ann.content}
      </p>

      {/* Footer */}
      {ann.expiresAt && (
        <p className="mt-3 text-xs text-slate-500">
          ⏰ Son geçerlilik:{' '}
          {new Date(ann.expiresAt).toLocaleDateString('tr-TR', {
            day: '2-digit', month: 'short', year: 'numeric',
          })}
        </p>
      )}
    </article>
  );
}

function EmptyState() {
  return (
    <div className="col-span-full flex flex-col items-center justify-center py-24 text-center">
      <div className="text-6xl mb-4 opacity-30">📭</div>
      <h2 className="text-xl font-semibold text-slate-400 mb-2">Henüz duyuru yok</h2>
      <p className="text-slate-500 text-sm mb-6">
        İlk duyuruyu oluşturmak için admin panelini ziyaret edin.
      </p>
      <Link
        href="/admin"
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors"
      >
        ➕ Yeni Duyuru Oluştur
      </Link>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────

export default async function HomePage() {
  // Server-side data fetch — no useEffect, no fetch(), pure async/await
  const result = await container.announcementRepository.findAll({
    activeOnly: true,
    pageSize:   50,
  });

  const announcements: IAnnouncement[] = result.data;

  // Group by type for stat chips
  const stats = Object.entries(
    announcements.reduce<Record<string, number>>((acc, ann) => {
      acc[ann.type] = (acc[ann.type] ?? 0) + 1;
      return acc;
    }, {}),
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950">
      {/* Header */}
      <header className="border-b border-slate-800/60 bg-slate-900/80 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🎓</span>
            <div>
              <span className="font-bold text-slate-100 text-base leading-none">Kampüs Duyuruları</span>
              <span className="block text-slate-500 text-xs leading-none mt-0.5">Akıllı Bildirim Sistemi</span>
            </div>
          </div>
          <Link
            href="/admin"
            id="nav-admin-link"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors shadow-lg shadow-indigo-500/20"
          >
            ⚙️ Admin
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        {/* Hero */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-100 mb-1">Güncel Duyurular</h1>
          <p className="text-slate-400 text-sm">
            {result.total > 0
              ? `${result.total} aktif duyuru listeleniyor.`
              : 'Henüz yayınlanmış duyuru bulunmuyor.'}
          </p>
        </div>

        {/* Stats chips */}
        {stats.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-8">
            {stats.map(([type, count]) => {
              const cfg = TYPE_CONFIG[type as AnnouncementType];
              return (
                <span
                  key={type}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium ${cfg.badge}`}
                >
                  {cfg.emoji} {cfg.label}
                  <span className="ml-0.5 opacity-70">({count})</span>
                </span>
              );
            })}
          </div>
        )}

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {announcements.length === 0 ? (
            <EmptyState />
          ) : (
            announcements.map((ann) => (
              <AnnouncementCard key={ann.id} ann={ann} />
            ))
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/40 mt-16 py-6">
        <p className="text-center text-xs text-slate-600">
          © 2026 Akıllı Kampüs Duyuru ve Bildirim Yönetim Sistemi
        </p>
      </footer>
    </div>
  );
}

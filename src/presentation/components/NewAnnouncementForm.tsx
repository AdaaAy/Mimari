'use client';

/**
 * NewAnnouncementForm — Presentation Layer (Client Component)
 *
 * Interactive form that calls publishAnnouncementAction via useActionState.
 * 'use client' is required because of:
 *   - useActionState (React 19 hook — state + pending)
 *   - useRef for form reset after success
 *
 * Zero business logic here — the action handles everything.
 */

import { useActionState, useEffect, useRef } from 'react';
import { publishAnnouncementAction, ActionResult } from '@/presentation/actions/announcement.actions';

const ANNOUNCEMENT_TYPES = [
  { value: 'EXAM',        label: '📝 Sınav',     color: 'text-red-400' },
  { value: 'EVENT',       label: '🎉 Etkinlik',  color: 'text-blue-400' },
  { value: 'FOOD_MENU',   label: '🍽️ Yemek',     color: 'text-green-400' },
  { value: 'LIBRARY',     label: '📚 Kütüphane', color: 'text-purple-400' },
  { value: 'GENERAL',     label: '📢 Genel',     color: 'text-yellow-400' },
  { value: 'TRANSPORT',   label: '🚌 Servis',    color: 'text-orange-400' },
  { value: 'SCHOLARSHIP', label: '🎓 Burs',      color: 'text-pink-400' },
] as const;

const PRIORITIES = [
  { value: 'LOW',      label: '🟢 Düşük' },
  { value: 'MEDIUM',   label: '🟡 Orta' },
  { value: 'HIGH',     label: '🟠 Yüksek' },
  { value: 'CRITICAL', label: '🔴 Kritik' },
] as const;

const AUDIENCES = [
  { value: 'ALL',     label: '👥 Herkes' },
  { value: 'STUDENT', label: '🎒 Öğrenciler' },
  { value: 'TEACHER', label: '👨‍🏫 Öğretmenler' },
  { value: 'ADMIN',   label: '⚙️ Yöneticiler' },
] as const;

export default function NewAnnouncementForm() {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(
    publishAnnouncementAction,
    null,
  );

  const formRef = useRef<HTMLFormElement>(null);

  // Reset form on success
  useEffect(() => {
    if (state?.success) {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Status Banner */}
      {state && (
        <div
          role="alert"
          className={`mb-6 px-5 py-4 rounded-xl text-sm font-medium border transition-all ${
            state.success
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-red-500/10 border-red-500/30 text-red-300'
          }`}
        >
          {state.message}
        </div>
      )}

      <form
        ref={formRef}
        action={action}
        id="new-announcement-form"
        className="space-y-5"
      >
        {/* Hidden author ID — replace with session in Faz 6 */}
        <input type="hidden" name="authorId" value="system" />

        {/* Title */}
        <div className="space-y-1.5">
          <label htmlFor="ann-title" className="block text-sm font-medium text-slate-300">
            Başlık <span className="text-red-400">*</span>
          </label>
          <input
            id="ann-title"
            name="title"
            type="text"
            maxLength={120}
            required
            placeholder="Duyuru başlığını girin…"
            className="w-full px-4 py-2.5 rounded-lg bg-slate-800/60 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
          />
        </div>

        {/* Content */}
        <div className="space-y-1.5">
          <label htmlFor="ann-content" className="block text-sm font-medium text-slate-300">
            İçerik <span className="text-red-400">*</span>
          </label>
          <textarea
            id="ann-content"
            name="content"
            rows={5}
            required
            placeholder="Duyuru içeriğini girin…"
            className="w-full px-4 py-2.5 rounded-lg bg-slate-800/60 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition resize-none"
          />
        </div>

        {/* Type + Priority row */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="ann-type" className="block text-sm font-medium text-slate-300">
              Tür <span className="text-red-400">*</span>
            </label>
            <select
              id="ann-type"
              name="type"
              required
              defaultValue=""
              className="w-full px-4 py-2.5 rounded-lg bg-slate-800/60 border border-slate-700 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
            >
              <option value="" disabled>Seçin…</option>
              {ANNOUNCEMENT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ann-priority" className="block text-sm font-medium text-slate-300">
              Öncelik <span className="text-red-400">*</span>
            </label>
            <select
              id="ann-priority"
              name="priority"
              required
              defaultValue=""
              className="w-full px-4 py-2.5 rounded-lg bg-slate-800/60 border border-slate-700 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
            >
              <option value="" disabled>Seçin…</option>
              {PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Target audience */}
        <div className="space-y-1.5">
          <label htmlFor="ann-audience" className="block text-sm font-medium text-slate-300">
            Hedef Kitle <span className="text-red-400">*</span>
          </label>
          <select
            id="ann-audience"
            name="targetAudience"
            required
            defaultValue=""
            className="w-full px-4 py-2.5 rounded-lg bg-slate-800/60 border border-slate-700 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
          >
            <option value="" disabled>Seçin…</option>
            {AUDIENCES.map((a) => (
              <option key={a.value} value={a.value}>{a.label}</option>
            ))}
          </select>
        </div>

        {/* Expiry date (optional) */}
        <div className="space-y-1.5">
          <label htmlFor="ann-expires" className="block text-sm font-medium text-slate-300">
            Son Geçerlilik Tarihi <span className="text-slate-500 text-xs">(opsiyonel)</span>
          </label>
          <input
            id="ann-expires"
            name="expiresAt"
            type="datetime-local"
            className="w-full px-4 py-2.5 rounded-lg bg-slate-800/60 border border-slate-700 text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition [color-scheme:dark]"
          />
        </div>

        {/* Submit */}
        <button
          id="submit-announcement-btn"
          type="submit"
          disabled={pending}
          className="w-full py-3 px-6 rounded-lg font-semibold text-sm bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-900 disabled:text-indigo-400 disabled:cursor-not-allowed text-white transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20"
        >
          {pending ? (
            <>
              <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              Yayınlanıyor…
            </>
          ) : (
            '📣 Duyuruyu Yayınla'
          )}
        </button>
      </form>
    </div>
  );
}

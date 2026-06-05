/**
 * Admin Page — Presentation Layer (Server Component)
 *
 * Static shell — rendered on the server, no DB calls needed here.
 * The interactive form is a Client Component (NewAnnouncementForm)
 * that calls a Server Action.
 *
 * Server Component + Client Component composition:
 *   AdminPage (Server) renders NewAnnouncementForm (Client)
 *   The Server Component provides the page chrome; the Client Component
 *   provides the interactive form with useActionState.
 */

import type { Metadata } from 'next';
import NewAnnouncementForm from '@/presentation/components/NewAnnouncementForm';

export const metadata: Metadata = {
  title: 'Admin Paneli — Akıllı Kampüs Duyuru Sistemi',
  description: 'Yeni kampüs duyurusu oluşturun ve tüm kanallara bildirin.',
};

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950">
      {/* Top nav */}
      <header className="border-b border-slate-800/60 bg-slate-900/80 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🎓</span>
            <span className="font-bold text-slate-100 text-lg tracking-tight">
              Kampüs Duyuru Sistemi
            </span>
          </div>
          <nav className="flex items-center gap-6 text-sm text-slate-400">
            <a href="/" className="hover:text-slate-200 transition">← Duyurular</a>
            <span className="text-indigo-400 font-medium">Admin Paneli</span>
          </nav>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        {/* Page header */}
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-medium mb-4">
            ⚙️ Yönetim Paneli
          </div>
          <h1 className="text-3xl font-bold text-slate-100 mb-2">
            Yeni Duyuru Oluştur
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed max-w-xl">
            Aşağıdaki formu doldurun. Duyuru yayınlandıktan sonra seçilen hedef
            kitleye otomatik olarak e-posta, SMS ve push bildirimi gönderilecektir.
          </p>
        </div>

        {/* Two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Form — 3 cols */}
          <div className="lg:col-span-3">
            <div className="bg-slate-900/60 border border-slate-800/60 rounded-2xl p-7 shadow-xl shadow-black/20 backdrop-blur">
              <NewAnnouncementForm />
            </div>
          </div>

          {/* Side panel — 2 cols */}
          <aside className="lg:col-span-2 space-y-5">
            {/* Architecture info card */}
            <div className="bg-slate-900/60 border border-slate-800/60 rounded-2xl p-5 shadow-lg backdrop-blur">
              <h2 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
                <span>🏗️</span> Mimari Akış
              </h2>
              <ol className="space-y-2 text-xs text-slate-400">
                {[
                  { step: '1', label: 'Form → Server Action', desc: 'publishAnnouncementAction' },
                  { step: '2', label: 'Factory', desc: 'AnnouncementFactory.create()' },
                  { step: '3', label: 'Repository', desc: 'IAnnouncementRepository.save()' },
                  { step: '4', label: 'NotificationCenter', desc: 'Singleton Subject.notify()' },
                  { step: '5', label: 'Observers', desc: 'Student & Teacher Observer.update()' },
                  { step: '6', label: 'Channels', desc: 'Email / SMS / Push adapters' },
                ].map(({ step, label, desc }) => (
                  <li key={step} className="flex items-start gap-2.5">
                    <span className="shrink-0 w-5 h-5 rounded-full bg-indigo-600/30 text-indigo-400 text-[10px] font-bold flex items-center justify-center">
                      {step}
                    </span>
                    <div>
                      <span className="text-slate-300 font-medium">{label}</span>
                      <span className="block font-mono text-[11px] text-slate-500">{desc}</span>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Channel legend */}
            <div className="bg-slate-900/60 border border-slate-800/60 rounded-2xl p-5 shadow-lg backdrop-blur">
              <h2 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
                <span>📡</span> Bildirim Kanalları
              </h2>
              <ul className="space-y-2 text-xs text-slate-400">
                {[
                  { icon: '📧', label: 'E-posta',  badge: 'Console (Dev)' },
                  { icon: '📱', label: 'SMS',       badge: 'Console (Dev)' },
                  { icon: '🔔', label: 'Push',      badge: 'Console (Dev)' },
                  { icon: '🖥️', label: 'In-App',    badge: 'Console (Dev)' },
                ].map(({ icon, label, badge }) => (
                  <li key={label} className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <span>{icon}</span>
                      <span className="text-slate-300">{label}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px]">
                      {badge}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

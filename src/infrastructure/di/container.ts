/**
 * Dependency Injection Container — Infrastructure Layer
 *
 * This is the single "composition root" of the application.
 * It is the ONLY place where:
 *   - Concrete classes are instantiated (new SomeConcreteClass())
 *   - Interface bindings are resolved (IRepo → PrismaRepo)
 *   - The observer graph is wired (NotificationCenter ← StudentObserver ← ...)
 *
 * ──────────────────────────────────────────────────────────────────────────
 * Why a manual DI container instead of InversifyJS / tsyringe?
 *   For this project's scope, a hand-crafted container is simpler, has zero
 *   extra dependencies, and is fully transparent. In a larger system,
 *   replace this file with an InversifyJS Container or a tRPC context factory.
 *
 * Next.js usage pattern (App Router):
 *   Import directly from this file in Server Components or Route Handlers:
 *
 *   import { container } from '@/infrastructure/di/container';
 *   const result = await container.publishAnnouncementUseCase.execute(input);
 *
 * ──────────────────────────────────────────────────────────────────────────
 * Singleton guarantees:
 *   - PrismaClient      → Singleton via prisma.client.ts globalThis guard
 *   - NotificationCenter → Singleton via its own static getInstance()
 *   - Logger            → Singleton via its own static getInstance()
 *   - The container object itself is a module-level singleton (ESM caching)
 * ──────────────────────────────────────────────────────────────────────────
 */

// ── Infrastructure: Prisma ────────────────────────────────────────────────
import { prisma }                        from '@/infrastructure/database/prisma.client';

// ── Infrastructure: Repositories ─────────────────────────────────────────
import { PrismaAnnouncementRepository }  from '@/infrastructure/repositories/prisma-announcement.repository';
import { PrismaUserRepository }          from '@/infrastructure/repositories/prisma-user.repository';

// ── Infrastructure: Notification Adapters ────────────────────────────────
import {
  ConsoleEmailAdapter,
  ConsoleSmsAdapter,
  ConsolePushAdapter,
  ConsoleInAppAdapter,
} from '@/infrastructure/notifications/console-notification.adapter';

// ── Application: Factories ────────────────────────────────────────────────
import { AnnouncementFactory }           from '@/application/factories/announcement.factory';
import { NotificationFactory }           from '@/application/factories/notification.factory';

// ── Application: Services ─────────────────────────────────────────────────
import { NotificationCenter }            from '@/application/services/notification-center.service';

// ── Domain: Observers ─────────────────────────────────────────────────────
import { StudentObserver }               from '@/domain/entities/student.observer';
import { TeacherObserver }               from '@/domain/entities/teacher.observer';
import { AdminObserver }                 from '@/domain/entities/admin.observer';

// ── Application: Use Cases ────────────────────────────────────────────────
import { PublishAnnouncementUseCase }    from '@/application/use-cases/publish-announcement.use-case';

// ── Infrastructure: Logger ────────────────────────────────────────────────
import { Logger }                        from '@/infrastructure/logger/logger';

const logger = Logger.getInstance('DIContainer');

// ═══════════════════════════════════════════════════════════════════════════
// 1. REPOSITORIES
// ═══════════════════════════════════════════════════════════════════════════

const announcementRepository = new PrismaAnnouncementRepository(prisma);
const userRepository         = new PrismaUserRepository(prisma);

// ═══════════════════════════════════════════════════════════════════════════
// 2. FACTORIES
// ═══════════════════════════════════════════════════════════════════════════

const announcementFactory    = new AnnouncementFactory();

const notificationFactory = new NotificationFactory();

// ═══════════════════════════════════════════════════════════════════════════
// 3. NOTIFICATION CENTER (Singleton Subject)
//    Build the observer graph at startup.
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Dynamic observers that fetch recipients at notification time.
 *
 * Design note: StudentObserver / TeacherObserver were designed to accept a
 * pre-loaded user list. Here we wrap them in a "lazy" observer that fetches
 * the latest users from the repository each time `update()` is called.
 * This ensures newly registered users receive notifications without needing
 * to restart the server.
 */
class LazyStudentObserver extends StudentObserver {
  constructor(private readonly repo: typeof userRepository) {
    // Pass an empty list — the override below fetches fresh users per call.
    super([], notificationFactory);
  }

  override async update(announcement: Parameters<StudentObserver['update']>[0]) {
    const students = await this.repo.findByRole('STUDENT');
    // Temporarily replace the injected students list for this dispatch.
    const fresh = new StudentObserver(students, notificationFactory);
    await fresh.update(announcement);
  }
}

class LazyTeacherObserver extends TeacherObserver {
  constructor(private readonly repo: typeof userRepository) {
    super([], notificationFactory);
  }

  override async update(announcement: Parameters<TeacherObserver['update']>[0]) {
    const teachers = await this.repo.findByRole('TEACHER');
    const fresh = new TeacherObserver(teachers, notificationFactory);
    await fresh.update(announcement);
  }
}

class LazyAdminObserver extends AdminObserver {
  constructor(private readonly repo: typeof userRepository) {
    super([], notificationFactory);
  }

  override async update(announcement: Parameters<AdminObserver['update']>[0]) {
    const admins = await this.repo.findByRole('ADMIN');
    const fresh = new AdminObserver(admins, notificationFactory);
    await fresh.update(announcement);
  }
}

// Wire the Singleton NotificationCenter with observers
const notificationCenter = NotificationCenter.getInstance();

const studentObserver = new LazyStudentObserver(userRepository);
const teacherObserver = new LazyTeacherObserver(userRepository);
const adminObserver = new LazyAdminObserver(userRepository);

notificationCenter.attach(studentObserver);
notificationCenter.attach(teacherObserver);
notificationCenter.attach(adminObserver);

logger.info('DI Container bootstrap complete.', {
  observers: notificationCenter.observerCount,
});

// ═══════════════════════════════════════════════════════════════════════════
// 4. USE CASES
// ═══════════════════════════════════════════════════════════════════════════

const publishAnnouncementUseCase = new PublishAnnouncementUseCase(
  announcementFactory,
  announcementRepository,
  notificationCenter,
);

// ═══════════════════════════════════════════════════════════════════════════
// 5. EXPORTED CONTAINER
//    API Routes and Server Components import from here.
// ═══════════════════════════════════════════════════════════════════════════

/**
 * The application's dependency graph, fully wired and ready to use.
 *
 * @example
 * // In a Next.js Route Handler:
 * import { container } from '@/infrastructure/di/container';
 * const { announcement } = await container.publishAnnouncementUseCase.execute(input);
 */
export const container = {
  // Repositories (for direct use in Server Components or other use cases)
  announcementRepository,
  userRepository,

  // Factories
  announcementFactory,
  notificationFactory,

  // Services
  notificationCenter,

  // Use Cases
  publishAnnouncementUseCase,
} as const;

export type AppContainer = typeof container;

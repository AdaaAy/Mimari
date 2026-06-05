/**
 * Logger — Infrastructure Layer
 *
 * Centralised, structured logging service implemented as a strict Singleton.
 *
 * Singleton Pattern rationale:
 *   - Guarantees one log stream per process — prevents duplicate handlers
 *     or inconsistent formatting across modules.
 *   - Private constructor forces all consumers to go through getInstance().
 *   - Module-level lazy initialisation: the instance is created only on
 *     first use, not at import time.
 *
 * SOLID compliance:
 *   - SRP : This class has exactly one job — format and emit log entries.
 *   - OCP : Add new log levels or transports by extending the class or
 *           composing transports — without touching existing methods.
 *   - DIP : Consumers depend on the ILogger interface, not on this class
 *           directly. Swap the concrete implementation in the DI container
 *           without touching any use case.
 */

// ---------------------------------------------------------------------------
// Log level type
// ---------------------------------------------------------------------------

export type LogLevel = 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';

// ---------------------------------------------------------------------------
// ILogger interface (Dependency Inversion — depend on this, not the class)
// ---------------------------------------------------------------------------

/**
 * The abstraction that the Application and Domain layers reference.
 * The Singleton class below is only instantiated by the Infrastructure DI
 * configuration — all other code depends solely on ILogger.
 */
export interface ILogger {
  info(message: string, context?: Record<string, unknown>): void;
  warn(message: string, context?: Record<string, unknown>): void;
  error(message: string, error?: unknown, context?: Record<string, unknown>): void;
  debug(message: string, context?: Record<string, unknown>): void;
}

// ---------------------------------------------------------------------------
// Singleton Logger implementation
// ---------------------------------------------------------------------------

/**
 * Concrete Singleton Logger.
 *
 * Access: Logger.getInstance().info(...)
 *
 * In production this could be replaced with a Winston / Pino transport by
 * changing only the Infrastructure DI binding — application code is unaffected.
 */
export class Logger implements ILogger {
  // ── Singleton mechanics ────────────────────────────────────────────────
  private static instance: Logger | null = null;

  /**
   * Private constructor prevents external `new Logger()` calls.
   * Only `getInstance()` may create the single instance.
   */
  private constructor(private readonly serviceName: string = 'CampusSystem') {}

  /**
   * Returns the shared Logger instance, creating it on first call.
   *
   * @param serviceName - Optional label embedded in every log line.
   *                      Respected only on the first call (subsequent calls
   *                      reuse the existing instance).
   */
  public static getInstance(serviceName?: string): Logger {
    if (Logger.instance === null) {
      Logger.instance = new Logger(serviceName);
    }
    return Logger.instance;
  }

  // ── Formatting helpers ─────────────────────────────────────────────────

  /**
   * Builds a structured log string.
   *
   * Format:
   *   [2026-06-04T12:34:56.789Z] [INFO] [CampusSystem] Message  { ...ctx }
   */
  private format(
    level: LogLevel,
    message: string,
    context?: Record<string, unknown>,
  ): string {
    const timestamp = new Date().toISOString();
    const base = `[${timestamp}] [${level.padEnd(5)}] [${this.serviceName}] ${message}`;
    return context && Object.keys(context).length > 0
      ? `${base}  ${JSON.stringify(context)}`
      : base;
  }

  // ── Public logging methods ─────────────────────────────────────────────

  /**
   * Log an informational message — routine system events.
   *
   * @example
   *   Logger.getInstance().info('Announcement created', { id: ann.id });
   */
  public info(message: string, context?: Record<string, unknown>): void {
    console.info(this.format('INFO', message, context));
  }

  /**
   * Log a warning — recoverable but noteworthy situations.
   *
   * @example
   *   Logger.getInstance().warn('Retrying push delivery', { attempt: 2 });
   */
  public warn(message: string, context?: Record<string, unknown>): void {
    console.warn(this.format('WARN', message, context));
  }

  /**
   * Log an error — failed operations that require attention.
   * Serialises the Error object (message + stack) when provided.
   *
   * @example
   *   Logger.getInstance().error('DB write failed', err, { announcementId });
   */
  public error(
    message: string,
    error?: unknown,
    context?: Record<string, unknown>,
  ): void {
    const errorCtx: Record<string, unknown> = { ...context };

    if (error instanceof Error) {
      errorCtx['errorMessage'] = error.message;
      errorCtx['stack'] = error.stack;
    } else if (error !== undefined) {
      errorCtx['rawError'] = String(error);
    }

    console.error(this.format('ERROR', message, errorCtx));
  }

  /**
   * Log a debug message — verbose output suppressed in production.
   * Only emits when NODE_ENV !== 'production'.
   *
   * @example
   *   Logger.getInstance().debug('Observer notified', { channel: 'EMAIL' });
   */
  public debug(message: string, context?: Record<string, unknown>): void {
    if (process.env.NODE_ENV !== 'production') {
      console.debug(this.format('DEBUG', message, context));
    }
  }

  // ── Test / hot-reload helper ────────────────────────────────────────────

  /**
   * ⚠️ FOR TESTING ONLY — resets the singleton so a fresh instance can be
   * created in unit tests. Never call this in production code.
   */
  public static resetInstance(): void {
    Logger.instance = null;
  }
}

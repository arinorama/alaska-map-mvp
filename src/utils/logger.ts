/* eslint-disable no-console */
type LogLevel = 'debug' | 'info' | 'warn' | 'error'

interface LogEntry {
  level: LogLevel
  tag: string
  message: string
  data?: unknown
  timestamp: number
}

type LogFunction = (tag: string, message: string, data?: unknown) => void

type Logger = Record<LogLevel, LogFunction>

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
}

const CONSOLE_METHODS: Record<LogLevel, typeof console.log> = {
  debug: console.debug,
  info: console.info,
  warn: console.warn,
  error: console.error,
}

const config = {
  // use VITE_ENABLE_LOGS if defined, otherwise use DEV mode
  enabled:
    import.meta.env.VITE_ENABLE_LOGS !== undefined
      ? import.meta.env.VITE_ENABLE_LOGS === 'true'
      : import.meta.env.DEV,
  // use VITE_LOG_LEVEL if defined, otherwise use DEV mode
  minLevel: (import.meta.env.VITE_LOG_LEVEL ||
    (import.meta.env.DEV ? 'debug' : 'warn')) as LogLevel,
}

function shouldLog(level: LogLevel): boolean {
  if (!config.enabled) {
    return false
  }
  return LOG_LEVELS[level] >= LOG_LEVELS[config.minLevel]
}

function formatLog(entry: LogEntry): string {
  return `[${entry.tag}] ${entry.message}`
}

function log(level: LogLevel, tag: string, message: string, data?: unknown): void {
  if (!shouldLog(level)) {
    return
  }

  const entry: LogEntry = {
    level,
    tag,
    message,
    data,
    timestamp: Date.now(),
  }

  const consoleMethod = CONSOLE_METHODS[level]
  consoleMethod(formatLog(entry), data !== undefined ? data : '')
}

function createLogFunction(level: LogLevel): LogFunction {
  return (tag: string, message: string, data?: unknown) => log(level, tag, message, data)
}

const logLevelKeys = Object.keys(LOG_LEVELS) as LogLevel[]

// Create logger object by mapping each level to its log function
// Example: { debug: fn, info: fn, warn: fn, error: fn }
export const logger: Logger = logLevelKeys.reduce((acc, level) => {
  acc[level] = createLogFunction(level)
  return acc
}, {} as Logger)

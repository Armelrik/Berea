export interface AppConfig {
  port: number;
  aiProvider: string;
  groq: { apiKey: string; model: string; baseUrl: string; timeoutMs: number };
  aiDailyQuota: number;
  aiAnonymousDailyQuota: number;
  sessionDays: number;
  corsOrigins: string[] | true;
  autoMigrate: boolean;
}

const int = (v: string | undefined, d: number) => (v && !Number.isNaN(Number(v)) ? Number(v) : d);

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const origins = (env.CORS_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  return {
    port: int(env.PORT, 3000),
    aiProvider: env.AI_PROVIDER || 'mock',
    groq: {
      apiKey: env.GROQ_API_KEY ?? '',
      model: env.GROQ_MODEL || 'openai/gpt-oss-120b',
      baseUrl: env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1',
      timeoutMs: int(env.AI_TIMEOUT_MS, 45_000),
    },
    aiDailyQuota: int(env.AI_DAILY_QUOTA, 30),
    aiAnonymousDailyQuota: int(env.AI_ANON_DAILY_QUOTA, 10),
    sessionDays: int(env.SESSION_DAYS, 30),
    corsOrigins: origins.length ? origins : true,
    autoMigrate: env.DB_AUTO_MIGRATE !== 'false',
  };
}

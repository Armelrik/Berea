import { Module, type DynamicModule } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

import { AiModule } from './ai/ai.module';
import { AuthModule } from './auth/auth.module';
import { BibleModule } from './bible/bible.module';
import { loadConfig, type AppConfig } from './common/config';
import { ApiExceptionFilter } from './common/errors';
import { CONFIG } from './common/tokens';
import type { DatabaseHandle } from './db/client';
import { DatabaseModule } from './db/database.module';
import { HealthController } from './health/health.controller';
import { JournalModule } from './journal/journal.module';
import { SyncModule } from './sync/sync.module';

@Module({})
export class AppModule {
  static forRoot(opts: { config?: Partial<AppConfig>; database?: DatabaseHandle } = {}): DynamicModule {
    const config: AppConfig = { ...loadConfig(), ...opts.config };
    return {
      module: AppModule,
      imports: [
        { module: ConfigHolder, global: true, providers: [{ provide: CONFIG, useValue: config }], exports: [CONFIG] },
        DatabaseModule.forRoot(opts.database),
        ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 120 }]),
        AuthModule,
        BibleModule,
        JournalModule,
        AiModule,
        SyncModule,
      ],
      controllers: [HealthController],
      providers: [
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: APP_FILTER, useClass: ApiExceptionFilter },
      ],
    };
  }
}

@Module({})
class ConfigHolder {}

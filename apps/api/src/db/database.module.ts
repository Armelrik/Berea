import { Global, Inject, Logger, Module, type DynamicModule, type OnApplicationShutdown, type OnModuleInit } from '@nestjs/common';

import { CONFIG, DB, DB_HANDLE } from '../common/tokens';
import type { AppConfig } from '../common/config';
import { createDatabase, type DatabaseHandle } from './client';
import { seedReferenceData } from './seed';

@Global()
@Module({})
export class DatabaseModule implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger('Database');

  constructor(
    @Inject(DB_HANDLE) private readonly handle: DatabaseHandle,
    @Inject(CONFIG) private readonly config: AppConfig,
  ) {}

  static forRoot(handle?: DatabaseHandle): DynamicModule {
    return {
      module: DatabaseModule,
      providers: [
        { provide: DB_HANDLE, useFactory: () => handle ?? createDatabase() },
        { provide: DB, useFactory: (h: DatabaseHandle) => h.db, inject: [DB_HANDLE] },
      ],
      exports: [DB, DB_HANDLE],
    };
  }

  async onModuleInit() {
    if (!this.config.autoMigrate) return;
    await this.handle.migrate();
    const { verses } = await seedReferenceData(this.handle.db, { log: (m) => this.logger.log(m) });
    this.logger.log(`Base ${this.handle.kind} prête — ${verses} versets.`);
  }

  async onApplicationShutdown() {
    await this.handle.close();
  }
}

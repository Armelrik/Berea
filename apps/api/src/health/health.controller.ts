import { Controller, Get, Inject } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { sql } from 'drizzle-orm';

import { DB, DB_HANDLE } from '../common/tokens';
import type { DatabaseHandle, Db } from '../db/client';

@ApiTags('Santé')
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(DB_HANDLE) private readonly handle: DatabaseHandle,
  ) {}

  @Get()
  async health() {
    await this.db.execute(sql`select 1`);
    return { status: 'ok', database: this.handle.kind, time: new Date().toISOString() };
  }
}

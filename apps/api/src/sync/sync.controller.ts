import { Body, Controller, HttpCode, Inject, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { syncRequestSchema } from '@berea/shared';
import type { z } from 'zod';

import { AuthGuard, CurrentUser, type AuthUser } from '../auth/auth.guard';
import { jsonSchema, ZodPipe } from '../common/zod';
import { SyncService } from './sync.service';

@ApiTags('Synchronisation')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('sync')
export class SyncController {
  constructor(@Inject(SyncService) private readonly sync: SyncService) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({
    summary: 'Synchroniser journal et méditations',
    description:
      'Envoie les modifications locales depuis la dernière synchronisation et reçoit celles du serveur depuis `cursor`. ' +
      'La dernière modification (updatedAt) gagne ; les versions refusées sont renvoyées.',
  })
  @ApiBody({ schema: jsonSchema(syncRequestSchema) })
  run(@CurrentUser() user: AuthUser, @Body(new ZodPipe(syncRequestSchema)) body: z.output<typeof syncRequestSchema>) {
    return this.sync.sync(user.id, body);
  }
}

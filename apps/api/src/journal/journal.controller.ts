import { Body, Controller, Delete, Get, HttpCode, Inject, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiQuery, ApiTags } from '@nestjs/swagger';
import { journalEntryInputSchema, journalEntryPatchSchema, journalKindSchema, paginationSchema, type JournalEntryInput } from '@berea/shared';
import { z } from 'zod';

import { AuthGuard, CurrentUser, type AuthUser } from '../auth/auth.guard';
import { jsonSchema, ZodPipe } from '../common/zod';
import { JournalService } from './journal.service';

const listSchema = paginationSchema.extend({ q: z.string().trim().max(100).optional(), kind: journalKindSchema.optional() });

@ApiTags('Journal')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('journal')
export class JournalController {
  constructor(@Inject(JournalService) private readonly journal: JournalService) {}

  @Get()
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'kind', required: false, enum: journalKindSchema.options })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'offset', required: false })
  list(@CurrentUser() user: AuthUser, @Query(new ZodPipe(listSchema)) query: z.output<typeof listSchema>) {
    return this.journal.list(user.id, query);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.journal.get(user.id, id);
  }

  @Post()
  @ApiBody({ schema: jsonSchema(journalEntryInputSchema) })
  create(@CurrentUser() user: AuthUser, @Body(new ZodPipe(journalEntryInputSchema)) body: JournalEntryInput) {
    return this.journal.create(user.id, body);
  }

  @Patch(':id')
  @ApiBody({ schema: jsonSchema(journalEntryPatchSchema) })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodPipe(journalEntryPatchSchema)) body: Partial<JournalEntryInput>,
  ) {
    return this.journal.update(user.id, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@CurrentUser() user: AuthUser, @Param('id', new ParseUUIDPipe()) id: string) {
    await this.journal.remove(user.id, id);
  }
}

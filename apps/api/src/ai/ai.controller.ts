import { Body, Controller, Delete, Get, HttpCode, Inject, Param, ParseUUIDPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { aiAskSchema, type AiAskInput } from '@berea/shared';
import { z } from 'zod';

import { AuthGuard, CurrentUser, OptionalAuthGuard, type AuthedRequest, type AuthUser } from '../auth/auth.guard';
import { jsonSchema, ZodPipe } from '../common/zod';
import { AiService } from './ai.service';

const renameSchema = z.object({ title: z.string().trim().min(1).max(80) });

@ApiTags('IA')
@Controller('ai')
export class AiController {
  constructor(@Inject(AiService) private readonly ai: AiService) {}

  @Post('ask')
  @HttpCode(200)
  @UseGuards(OptionalAuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Poser une question à l’assistant',
    description: 'Connexion facultative. Connecté : quota personnel et conversation enregistrée. Références vérifiées contre la base.',
  })
  @ApiBody({ schema: jsonSchema(aiAskSchema) })
  ask(@Body(new ZodPipe(aiAskSchema)) body: AiAskInput, @Req() req: AuthedRequest) {
    return this.ai.ask(body, { userId: req.user?.id, ip: req.ip ?? 'unknown' });
  }

  @Get('quota')
  @UseGuards(OptionalAuthGuard)
  @ApiBearerAuth()
  quota(@Req() req: AuthedRequest) {
    return this.ai.quota(req.user?.id, req.ip ?? 'unknown');
  }

  @Get('conversations')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  list(@CurrentUser() user: AuthUser) {
    return this.ai.listConversations(user.id);
  }

  @Get('conversations/:id')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  get(@CurrentUser() user: AuthUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.ai.getConversation(user.id, id);
  }

  @Patch('conversations/:id')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiBody({ schema: jsonSchema(renameSchema) })
  rename(@CurrentUser() user: AuthUser, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodPipe(renameSchema)) body: { title: string }) {
    return this.ai.renameConversation(user.id, id, body.title);
  }

  @Delete('conversations/:id')
  @HttpCode(204)
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  async remove(@CurrentUser() user: AuthUser, @Param('id', new ParseUUIDPipe()) id: string) {
    await this.ai.deleteConversation(user.id, id);
  }
}

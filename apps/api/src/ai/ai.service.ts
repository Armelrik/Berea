import { HttpException, HttpStatus, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { AiAskInput, AssistantAnswer } from '@berea/shared';
import { and, asc, count, desc, eq, gte } from 'drizzle-orm';

import { sha256 } from '../auth/password';
import { BibleService } from '../bible/bible.service';
import type { AppConfig } from '../common/config';
import { AI_PROVIDER, CONFIG, DB } from '../common/tokens';
import type { Db } from '../db/client';
import { aiConversations, aiMessages, aiUsage } from '../db/schema';
import { AiBusyError } from './groq';
import type { AiProvider } from './provider';

const startOfUtcDay = () => {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

@Injectable()
export class AiService {
  private readonly logger = new Logger('AI');

  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(CONFIG) private readonly config: AppConfig,
    @Inject(AI_PROVIDER) private readonly provider: AiProvider,
    @Inject(BibleService) private readonly bible: BibleService,
  ) {}

  private quotaFor(userId: string | undefined, ip: string) {
    return userId
      ? { key: `user:${userId}`, limit: this.config.aiDailyQuota }
      : { key: `ip:${sha256(ip).slice(0, 24)}`, limit: this.config.aiAnonymousDailyQuota };
  }

  private async usedToday(key: string) {
    const [{ n }] = await this.db
      .select({ n: count() })
      .from(aiUsage)
      .where(and(eq(aiUsage.quotaKey, key), eq(aiUsage.status, 'ok'), gte(aiUsage.createdAt, startOfUtcDay())));
    return n;
  }

  async quota(userId: string | undefined, ip: string) {
    const q = this.quotaFor(userId, ip);
    const used = await this.usedToday(q.key);
    return { limit: q.limit, used, remaining: Math.max(0, q.limit - used), resetsAt: new Date(startOfUtcDay().getTime() + 86400000).toISOString() };
  }

  async ask(input: AiAskInput, ctx: { userId?: string; ip: string }): Promise<AssistantAnswer> {
    const q = this.quotaFor(ctx.userId, ctx.ip);
    const used = await this.usedToday(q.key);
    if (used >= q.limit) {
      throw new HttpException(
        { code: 'QUOTA_EXCEEDED', message: 'Quota quotidien de questions atteint. Il sera renouvelé demain.', details: { limit: q.limit } },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const conversation = ctx.userId ? await this.findOrCreateConversation(ctx.userId, input) : undefined;
    const history = conversation
      ? (await this.db.select().from(aiMessages).where(eq(aiMessages.conversationId, conversation.id)).orderBy(desc(aiMessages.createdAt)).limit(6))
          .reverse()
          .map((m) => ({ role: m.role as 'user' | 'assistant', text: m.text }))
      : [];

    const started = Date.now();
    const base = {
      userId: ctx.userId ?? null,
      quotaKey: q.key,
      mode: input.mode,
      provider: this.provider.name,
      model: this.provider.model,
      promptVersion: this.provider.promptVersion,
    };

    let result;
    try {
      const passages = await this.bible.retrieve(input.question);
      result = await this.provider.generate({ question: input.question, mode: input.mode, history, passages });
    } catch (e) {
      await this.db.insert(aiUsage).values({ ...base, latencyMs: Date.now() - started, status: 'error' });
      this.logger.error(`Fournisseur ${this.provider.name} en échec : ${e instanceof Error ? e.message : e}`);
      if (e instanceof AiBusyError) {
        throw new HttpException(
          {
            code: 'AI_BUSY',
            message: 'L’assistant est très sollicité en ce moment. Réessayez dans quelques instants.',
            details: { retryAfterSeconds: e.retryAfterSeconds },
          },
          HttpStatus.SERVICE_UNAVAILABLE,
        );
      }
      throw new HttpException({ code: 'AI_UNAVAILABLE', message: 'L’assistant est momentanément indisponible.' }, HttpStatus.BAD_GATEWAY);
    }

    // Validation des références avant affichage : rien qui ne soit dans la base.
    const { valid, rejected } = await this.bible.verifyRefs(result.answer.references);
    const answer: AssistantAnswer = {
      ...result.answer,
      references: valid,
      meta: { provider: this.provider.name, model: this.provider.model, quota: { limit: q.limit, used: used + 1, remaining: Math.max(0, q.limit - used - 1) } },
    };

    await this.db.insert(aiUsage).values({
      ...base,
      latencyMs: Date.now() - started,
      inputTokens: result.usage.inputTokens,
      outputTokens: result.usage.outputTokens,
      referencesReturned: valid.length,
      referencesRejected: rejected.length,
      status: 'ok',
    });

    if (conversation) {
      await this.db.insert(aiMessages).values([
        { conversationId: conversation.id, role: 'user', text: input.question, mode: input.mode },
        { conversationId: conversation.id, role: 'assistant', text: answer.summary, answer },
      ]);
      await this.db.update(aiConversations).set({ updatedAt: new Date() }).where(eq(aiConversations.id, conversation.id));
    }
    return answer;
  }

  private async findOrCreateConversation(userId: string, input: AiAskInput) {
    if (input.conversationId) {
      const [existing] = await this.db
        .select()
        .from(aiConversations)
        .where(and(eq(aiConversations.userId, userId), eq(aiConversations.clientId, input.conversationId)));
      if (existing) return existing;
    }
    const [created] = await this.db
      .insert(aiConversations)
      .values({ userId, clientId: input.conversationId ?? null, title: input.question.slice(0, 60) })
      .returning();
    return created;
  }

  listConversations(userId: string) {
    return this.db
      .select({ id: aiConversations.id, clientId: aiConversations.clientId, title: aiConversations.title, updatedAt: aiConversations.updatedAt })
      .from(aiConversations)
      .where(eq(aiConversations.userId, userId))
      .orderBy(desc(aiConversations.updatedAt))
      .limit(100);
  }

  async getConversation(userId: string, id: string) {
    const [conv] = await this.db.select().from(aiConversations).where(and(eq(aiConversations.id, id), eq(aiConversations.userId, userId)));
    if (!conv) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Conversation introuvable.' });
    const messages = await this.db.select().from(aiMessages).where(eq(aiMessages.conversationId, id)).orderBy(asc(aiMessages.createdAt));
    return { ...conv, messages };
  }

  async renameConversation(userId: string, id: string, title: string) {
    const [conv] = await this.db
      .update(aiConversations)
      .set({ title, updatedAt: new Date() })
      .where(and(eq(aiConversations.id, id), eq(aiConversations.userId, userId)))
      .returning();
    if (!conv) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Conversation introuvable.' });
    return conv;
  }

  async deleteConversation(userId: string, id: string) {
    const rows = await this.db
      .delete(aiConversations)
      .where(and(eq(aiConversations.id, id), eq(aiConversations.userId, userId)))
      .returning({ id: aiConversations.id });
    if (!rows.length) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Conversation introuvable.' });
  }
}

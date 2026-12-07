import { ConflictException, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import type { LoginInput, RegisterInput } from '@berea/shared';
import { and, eq, isNull } from 'drizzle-orm';

import type { AppConfig } from '../common/config';
import { CONFIG, DB } from '../common/tokens';
import type { Db } from '../db/client';
import { aiConversations, aiMessages, journalEntries, meditations, userSessions, users } from '../db/schema';
import { hashPassword, newToken, sha256, verifyPassword } from './password';

export interface PublicUser {
  id: string;
  email: string;
  displayName: string | null;
  createdAt: string;
}

const toPublic = (u: typeof users.$inferSelect): PublicUser => ({
  id: u.id,
  email: u.email,
  displayName: u.displayName,
  createdAt: u.createdAt.toISOString(),
});

// Empêche de distinguer « e-mail inconnu » de « mauvais mot de passe » par le temps de réponse.
let dummyHash: Promise<string> | undefined;

@Injectable()
export class AuthService {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(CONFIG) private readonly config: AppConfig,
  ) {}

  async register(input: RegisterInput, userAgent?: string) {
    const existing = await this.db.select({ id: users.id }).from(users).where(eq(users.email, input.email)).limit(1);
    if (existing.length) throw new ConflictException({ code: 'EMAIL_TAKEN', message: 'Un compte existe déjà avec cette adresse.' });
    const [user] = await this.db
      .insert(users)
      .values({ email: input.email, passwordHash: await hashPassword(input.password), displayName: input.displayName ?? null })
      .returning();
    return { user: toPublic(user), ...(await this.createSession(user.id, userAgent)) };
  }

  async login(input: LoginInput, userAgent?: string) {
    const [user] = await this.db.select().from(users).where(eq(users.email, input.email)).limit(1);
    dummyHash ??= hashPassword('berea-dummy-password');
    const ok = await verifyPassword(input.password, user?.passwordHash ?? (await dummyHash));
    if (!user || !ok) throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS', message: 'E-mail ou mot de passe incorrect.' });
    return { user: toPublic(user), ...(await this.createSession(user.id, userAgent)) };
  }

  private async createSession(userId: string, userAgent?: string) {
    const token = newToken();
    const expiresAt = new Date(Date.now() + this.config.sessionDays * 86400000);
    await this.db.insert(userSessions).values({ userId, tokenHash: sha256(token), userAgent: userAgent?.slice(0, 200) ?? null, expiresAt });
    return { token, expiresAt: expiresAt.toISOString() };
  }

  async logout(sessionId: string) {
    await this.db.update(userSessions).set({ revokedAt: new Date() }).where(eq(userSessions.id, sessionId));
  }

  /** Déconnexion de tous les appareils (§5.1). */
  async logoutAll(userId: string) {
    await this.db
      .update(userSessions)
      .set({ revokedAt: new Date() })
      .where(and(eq(userSessions.userId, userId), isNull(userSessions.revokedAt)));
  }

  async me(userId: string): Promise<PublicUser> {
    const [user] = await this.db.select().from(users).where(eq(users.id, userId));
    return toPublic(user);
  }

  async updateProfile(userId: string, displayName: string) {
    const [user] = await this.db.update(users).set({ displayName, updatedAt: new Date() }).where(eq(users.id, userId)).returning();
    return toPublic(user);
  }

  /** Export des données personnelles (RGPD, §5.1 / §13). */
  async exportData(userId: string) {
    const profile = await this.me(userId);
    const strip = <T extends { userId: string; changeSeq: number; deletedAt: Date | null }>({ userId: _u, changeSeq: _s, deletedAt: _d, ...r }: T) => r;
    const journal = (await this.db.select().from(journalEntries).where(and(eq(journalEntries.userId, userId), isNull(journalEntries.deletedAt)))).map(strip);
    const meditationList = (await this.db.select().from(meditations).where(and(eq(meditations.userId, userId), isNull(meditations.deletedAt)))).map(strip);
    const conversations = await this.db.select().from(aiConversations).where(eq(aiConversations.userId, userId));
    const messages = conversations.length
      ? await Promise.all(conversations.map((c) => this.db.select().from(aiMessages).where(eq(aiMessages.conversationId, c.id))))
      : [];
    return {
      exportedAt: new Date().toISOString(),
      profile,
      journal,
      meditations: meditationList,
      conversations: conversations.map((c, i) => ({ ...c, messages: messages[i] })),
    };
  }

  /** Suppression du compte : cascade sur sessions, journal et conversations. */
  async deleteAccount(userId: string) {
    await this.db.delete(users).where(eq(users.id, userId));
  }
}

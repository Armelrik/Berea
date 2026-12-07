import { CanActivate, createParamDecorator, ExecutionContext, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { and, eq, gt, isNull } from 'drizzle-orm';
import type { Request } from 'express';

import { DB } from '../common/tokens';
import type { Db } from '../db/client';
import { userSessions, users } from '../db/schema';
import { sha256 } from './password';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string | null;
  sessionId: string;
}

export type AuthedRequest = Request & { user?: AuthUser; id?: string };

async function resolveUser(db: Db, req: AuthedRequest): Promise<AuthUser | undefined> {
  const header = req.header('authorization') ?? '';
  const match = header.match(/^Bearer\s+([\w-]{20,})$/i);
  if (!match) return undefined;
  const [row] = await db
    .select({ id: users.id, email: users.email, displayName: users.displayName, sessionId: userSessions.id })
    .from(userSessions)
    .innerJoin(users, eq(users.id, userSessions.userId))
    .where(and(eq(userSessions.tokenHash, sha256(match[1])), isNull(userSessions.revokedAt), gt(userSessions.expiresAt, new Date())))
    .limit(1);
  return row;
}

/** Exige une session valide (jeton Bearer opaque). */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(@Inject(DB) private readonly db: Db) {}

  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const user = await resolveUser(this.db, req);
    if (!user) throw new UnauthorizedException({ code: 'UNAUTHORIZED', message: 'Authentification requise.' });
    req.user = user;
    return true;
  }
}

/** Identifie l'utilisateur s'il est connecté, sans l'exiger. */
@Injectable()
export class OptionalAuthGuard implements CanActivate {
  constructor(@Inject(DB) private readonly db: Db) {}

  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    req.user = await resolveUser(this.db, req);
    return true;
  }
}

export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest<AuthedRequest>().user);

import { Body, Controller, Delete, Get, HttpCode, Inject, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { loginSchema, registerSchema, updateProfileSchema, type LoginInput, type RegisterInput } from '@berea/shared';
import { Throttle } from '@nestjs/throttler';

import { jsonSchema, ZodPipe } from '../common/zod';
import { AuthGuard, CurrentUser, type AuthedRequest, type AuthUser } from './auth.guard';
import { AuthService } from './auth.service';

@ApiTags('Auth & compte')
@Controller()
export class AuthController {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  @Post('auth/register')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Créer un compte (e-mail / mot de passe)' })
  @ApiBody({ schema: jsonSchema(registerSchema) })
  register(@Body(new ZodPipe(registerSchema)) body: RegisterInput, @Req() req: AuthedRequest) {
    return this.auth.register(body, req.header('user-agent'));
  }

  @Post('auth/login')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Se connecter — renvoie un jeton Bearer opaque' })
  @ApiBody({ schema: jsonSchema(loginSchema) })
  login(@Body(new ZodPipe(loginSchema)) body: LoginInput, @Req() req: AuthedRequest) {
    return this.auth.login(body, req.header('user-agent'));
  }

  @Post('auth/logout')
  @HttpCode(204)
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  async logout(@CurrentUser() user: AuthUser) {
    await this.auth.logout(user.sessionId);
  }

  @Post('auth/logout-all')
  @HttpCode(204)
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Déconnecter tous les appareils' })
  async logoutAll(@CurrentUser() user: AuthUser) {
    await this.auth.logoutAll(user.id);
  }

  @Get('me')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user.id);
  }

  @Patch('me')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiBody({ schema: jsonSchema(updateProfileSchema) })
  update(@CurrentUser() user: AuthUser, @Body(new ZodPipe(updateProfileSchema)) body: { displayName: string }) {
    return this.auth.updateProfile(user.id, body.displayName);
  }

  @Get('me/export')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Exporter mes données personnelles' })
  export(@CurrentUser() user: AuthUser) {
    return this.auth.exportData(user.id);
  }

  @Delete('me')
  @HttpCode(204)
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Supprimer mon compte et toutes mes données' })
  async remove(@CurrentUser() user: AuthUser) {
    await this.auth.deleteAccount(user.id);
  }
}

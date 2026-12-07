import 'reflect-metadata';

import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule, type OpenAPIObject } from '@nestjs/swagger';

import { AppModule } from './app.module';
import { loadConfig, type AppConfig } from './common/config';
import { requestId } from './common/request-id';
import type { DatabaseHandle } from './db/client';

export const API_PREFIX = 'v1';

export async function createApp(opts: { config?: Partial<AppConfig>; database?: DatabaseHandle; logger?: boolean } = {}) {
  const config: AppConfig = { ...loadConfig(), ...opts.config };
  const app = await NestFactory.create<NestExpressApplication>(AppModule.forRoot({ config, database: opts.database }), {
    logger: opts.logger === false ? false : undefined,
  });

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(requestId);
  app.enableCors({ origin: config.corsOrigins, exposedHeaders: ['x-request-id'] });
  app.setGlobalPrefix(API_PREFIX);
  app.enableShutdownHooks();

  const document = buildOpenApi(app);
  SwaggerModule.setup('docs', app, document, { jsonDocumentUrl: 'docs/openapi.json' });
  return { app, document };
}

function buildOpenApi(app: NestExpressApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('API BEREA')
    .setDescription(
      'API centrale privée de BEREA (Web, iOS, Android). Erreurs au format { error: { code, message, details?, requestId } }. ' +
        'Authentification par jeton Bearer opaque obtenu via /v1/auth/login.',
    )
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  return SwaggerModule.createDocument(app, config);
}

import { Logger } from '@nestjs/common';

import { createApp } from './app';
import { loadConfig } from './common/config';

async function bootstrap() {
  const { port } = loadConfig();
  const { app } = await createApp();
  await app.listen(port, '0.0.0.0');
  Logger.log(`API BEREA : http://localhost:${port}/v1 — documentation : http://localhost:${port}/docs`, 'Bootstrap');
}

bootstrap();

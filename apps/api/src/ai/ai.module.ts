import { Module } from '@nestjs/common';

import { BibleModule } from '../bible/bible.module';
import type { AppConfig } from '../common/config';
import { AI_PROVIDER, CONFIG } from '../common/tokens';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { createAiProvider } from './provider';

@Module({
  imports: [BibleModule],
  controllers: [AiController],
  providers: [AiService, { provide: AI_PROVIDER, useFactory: (c: AppConfig) => createAiProvider(c.aiProvider), inject: [CONFIG] }],
})
export class AiModule {}

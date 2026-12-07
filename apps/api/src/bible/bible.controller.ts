import { Controller, Get, Inject, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { bibleSearchSchema } from '@berea/shared';
import { z } from 'zod';

import { ZodPipe } from '../common/zod';
import { BibleService, DEFAULT_TRANSLATION } from './bible.service';

const verifySchema = z.object({ ref: z.string().trim().min(3).max(60), translation: z.string().default(DEFAULT_TRANSLATION) });

@ApiTags('Bible')
@Controller('bible')
export class BibleController {
  constructor(@Inject(BibleService) private readonly bible: BibleService) {}

  @Get('translations')
  @ApiOperation({ summary: 'Traductions et statut de leurs droits' })
  translations() {
    return this.bible.translations();
  }

  @Get('books')
  @ApiOperation({ summary: 'Catalogue des 66 livres' })
  books() {
    return this.bible.books();
  }

  @Get('search')
  @ApiQuery({ name: 'q', example: 'lumière' })
  @ApiQuery({ name: 'translation', required: false, example: 'LSG' })
  @ApiQuery({ name: 'limit', required: false })
  search(@Query(new ZodPipe(bibleSearchSchema)) query: z.output<typeof bibleSearchSchema>) {
    return this.bible.search(query.q, query.translation, query.limit);
  }

  @Get('verify')
  @ApiOperation({ summary: 'Vérifier une référence (« Jean 1:1-3 ») contre la base' })
  @ApiQuery({ name: 'ref', example: 'Jean 1:1-3' })
  verify(@Query(new ZodPipe(verifySchema)) query: z.output<typeof verifySchema>) {
    return this.bible.verifyText(query.ref, query.translation);
  }

  @Get(':translation/:book/:chapter')
  @ApiOperation({ summary: 'Lire un chapitre' })
  chapter(@Param('translation') translation: string, @Param('book') book: string, @Param('chapter', ParseIntPipe) chapter: number) {
    return this.bible.chapter(translation.toUpperCase(), book.toUpperCase(), chapter);
  }
}

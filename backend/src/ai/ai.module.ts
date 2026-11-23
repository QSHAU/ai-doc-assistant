import { Module } from '@nestjs/common';
import { OllamaEmbeddingsService } from './ollama-embeddings.service';
import { EmbeddingsProvider } from './embeddings.provider';
import { LlmProvider } from './llm.provider';
import { OllamaLlmService } from './ollama-llm.service';

@Module({
  exports: [EmbeddingsProvider, LlmProvider],
  providers: [
    {
      provide: EmbeddingsProvider,
      useClass: OllamaEmbeddingsService,
    },
    {
      provide: LlmProvider,
      useClass: OllamaLlmService,
    },
  ],
})
export class AiModule {}

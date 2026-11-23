import { Injectable } from '@nestjs/common';
import { DocumentsService } from '../documents/documents.service';
import { LlmProvider } from '../ai/llm.provider';
import { buildRagMessages } from './utils/build-rag-messages';
import { ChatAnswer } from './types/chat-answer';
import { extractCitedSources } from './utils/extract-cited-sources';

@Injectable()
export class ChatService {
  constructor(
    private documentService: DocumentsService,
    private llmProvider: LlmProvider,
  ) {}

  async answer(
    documentId: string,
    userId: string,
    question: string,
  ): Promise<ChatAnswer> {
    const retrievedSources = await this.documentService.search(
      documentId,
      userId,
      question,
    );

    if (retrievedSources.length === 0) {
      return {
        answer: 'Нет доступных фрагментов для ответа',
        retrievedSources,
        citedSources: [],
      };
    }

    const answer = await this.llmProvider.generate(
      buildRagMessages(question, retrievedSources),
    );

    const citedSources = extractCitedSources(answer, retrievedSources);

    return { answer, retrievedSources, citedSources };
  }
}

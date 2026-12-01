import { Injectable, NotFoundException } from '@nestjs/common';
import { DocumentsService } from '../documents/documents.service';
import { LlmProvider } from '../ai/llm.provider';
import { buildRagMessages } from './utils/build-rag-messages';
import { ChatAnswer } from './types/chat-answer';
import { extractCitedSources } from './utils/extract-cited-sources';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ChatService {
  constructor(
    private documentService: DocumentsService,
    private llmProvider: LlmProvider,
    private prisma: PrismaService,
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
      const result = {
        answer: 'Нет доступных фрагментов для ответа',
        retrievedSources,
        citedSources: [],
      };

      await this.saveExchange(userId, documentId, question, result);
      return result;
    }

    const answer = await this.llmProvider.generate(
      buildRagMessages(question, retrievedSources),
    );

    const citedSources = extractCitedSources(answer, retrievedSources);

    const result: ChatAnswer = { answer, retrievedSources, citedSources };

    await this.saveExchange(userId, documentId, question, result);
    return result;
  }

  async getHistory(documentId: string, userId: string) {
    const document = await this.prisma.document.findUnique({
      where: { id: documentId, userId: userId },
    });
    if (!document) {
      throw new NotFoundException('Документ не найден');
    }

    const conversation = await this.prisma.conversation.findUnique({
      where: {
        userId_documentId: {
          userId: userId,
          documentId: documentId,
        },
      },
    });

    if (!conversation) {
      return [];
    }

    return this.prisma.message.findMany({
      where: {
        conversationId: conversation.id,
      },
      orderBy: [{ createdAt: 'asc' }, { role: 'asc' }],
    });
  }

  private async saveExchange(
    userId: string,
    documentId: string,
    question: string,
    result: ChatAnswer,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const conversation = await tx.conversation.upsert({
        where: {
          userId_documentId: {
            userId: userId,
            documentId: documentId,
          },
        },
        update: {},
        create: {
          userId,
          documentId,
        },
      });
      await tx.message.create({
        data: {
          role: 'USER',
          conversationId: conversation.id,
          content: question,
        },
      });
      await tx.message.create({
        data: {
          role: 'ASSISTANT',
          conversationId: conversation.id,
          content: result.answer,
          sources: result.citedSources.map((source) => {
            return {
              id: source.id,
              documentId: source.documentId,
              chunkIndex: source.chunkIndex,
              content: source.content,
            };
          }),
        },
      });
    });
  }
}

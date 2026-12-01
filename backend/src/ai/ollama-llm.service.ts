import { Injectable } from '@nestjs/common';
import { LlmMessage, LlmProvider } from './llm.provider';
import { ConfigService } from '@nestjs/config';

interface MessageResponse {
  done: boolean;
  done_reason: string;
  message: { content: string };
}

@Injectable()
export class OllamaLlmService implements LlmProvider {
  private readonly baseUrl: string;
  private readonly llmModel: string;
  private readonly llmTimeout: number;
  private readonly llmContext: number;

  constructor(private config: ConfigService) {
    this.baseUrl = this.config.get<string>(
      'OLLAMA_BASE_URL',
      'http://localhost:11434',
    );
    this.llmModel = this.config.get<string>(
      'OLLAMA_LLM_MODEL',
      'qwen3:4b-instruct-2507-q4_K_M',
    );
    this.llmTimeout = Number(
      this.config.get<string>('OLLAMA_LLM_TIMEOUT', '120000'),
    );
    this.llmContext = Number(
      this.config.get<number>('OLLAMA_LLM_CONTEXT', 8192),
    );

    if (!Number.isInteger(this.llmTimeout) || this.llmTimeout <= 0) {
      throw Error('Ошибка с настройкой OLLAMA_LLM_TIMEOUT');
    }

    if (!Number.isInteger(this.llmContext) || this.llmContext <= 0) {
      throw new Error('Ошибка с настройкой OLLAMA_LLM_CONTEXT');
    }
  }

  async generate(messages: LlmMessage[]): Promise<string> {
    const postData = {
      model: this.llmModel,
      messages,
      stream: false,
      options: {
        temperature: 0,
        num_ctx: this.llmContext,
        num_predict: 256,
      },
    };
    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(postData),
        signal: AbortSignal.timeout(this.llmTimeout),
      });

      if (!response.ok) {
        throw new Error(`Ошибка ${response.status}`);
      }

      const body: unknown = await response.json();

      if (this.isMessageResponse(body)) {
        if (body.done_reason === 'length') {
          throw new Error('Ответ Ollama остановлен по лимиту токенов');
        } else if (body.done_reason !== 'stop') {
          throw new Error(body.done_reason);
        }
        if (body.message.content.trim().length > 0) {
          return body.message.content;
        } else {
          throw new Error('Ollama вернула пустой ответ');
        }
      } else {
        throw new Error('Некорректный ответ Ollama');
      }
    } catch (err) {
      if (err instanceof DOMException) {
        if (err.name === 'TimeoutError') {
          throw Error(`Превышено время ожидания: ${this.llmTimeout}ms`, {
            cause: err,
          });
        }
        throw err;
      }
      console.error('Что то не удалось', err);
      throw err;
    }
  }

  private isMessageResponse(body: unknown): body is MessageResponse {
    if (!body || Array.isArray(body) || typeof body !== 'object') {
      return false;
    }
    if (
      !('done' in body) ||
      body.done !== true ||
      !('message' in body) ||
      Array.isArray(body.message) ||
      typeof body.message !== 'object' ||
      !body.message ||
      !('done_reason' in body) ||
      typeof body.done_reason !== 'string'
    )
      return false;
    if ('content' in body.message && typeof body.message.content === 'string') {
      return true;
    } else {
      return false;
    }
  }
}

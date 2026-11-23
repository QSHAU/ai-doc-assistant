export type LlmMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

export abstract class LlmProvider {
  abstract generate(messages: LlmMessage[]): Promise<string>;
}

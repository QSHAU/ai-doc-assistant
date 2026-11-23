import { SearchResult } from '../../documents/types/document-service-type';

export type ChatAnswer = {
  answer: string;
  retrievedSources: SearchResult[];
  citedSources: SearchResult[];
};

import { SearchResult } from '../../documents/types/document-service-type';

export function extractCitedSources(
  answer: string,
  retrievedSources: SearchResult[],
): SearchResult[] {
  const citedSources: SearchResult[] = [];
  const matches = answer.matchAll(/\[source:([^\]\s]+)\]/g);

  for (const match of matches) {
    const source = retrievedSources.find((source) => source.id === match[1]);

    if (!source) {
      throw new Error(`Неизвестный источник ${match[1]}`);
    }

    if (!citedSources.some((citiedSource) => citiedSource.id === source.id))
      citedSources.push(source);
  }

  return citedSources;
}

/**
 * Document Parsing & Local Document Ingestion Engine
 * Handles local file ingestion, MIME type parsing, metadata extraction,
 * semantic chunking with configurable token overlap, and cryptographic SHA-256 hashing.
 */

import type {
  DocumentChunk,
  IDocumentParser,
  ILocalDocumentIngestion,
  IngestFileInput,
  ParsedDocument,
  SourceCredibilityTier,
} from '../contracts/knowledge.js';
import { computeSimpleSha256 } from './hashUtils.js';

export class DocumentParser implements IDocumentParser {
  public async parse(
    content: string,
    mimeType: string,
    options: {
      readonly documentId: string;
      readonly title: string;
      readonly sourceUrl: string;
      readonly chunkSize?: number;
      readonly chunkOverlap?: number;
    }
  ): Promise<ParsedDocument> {
    const rawText = this.extractRawText(content, mimeType);
    const hash = computeSimpleSha256(rawText);

    const words = rawText.split(/\s+/).filter(Boolean);
    const wordCount = words.length;
    const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));

    // Extract simple keywords (words > 4 chars with highest frequency)
    const freq: Record<string, number> = {};
    for (const w of words) {
      const clean = w.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (clean.length >= 4) {
        freq[clean] = (freq[clean] || 0) + 1;
      }
    }
    const keywords = Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([k]) => k);

    // Dynamic Chunking with token overlap
    const chunkSizeChars = (options.chunkSize || 250) * 4; // ~4 chars per token
    const overlapChars = (options.chunkOverlap || 40) * 4;

    const chunks: DocumentChunk[] = [];
    let startChar = 0;
    let chunkIndex = 0;

    while (startChar < rawText.length) {
      const endChar = Math.min(rawText.length, startChar + chunkSizeChars);
      const chunkText = rawText.slice(startChar, endChar);

      // Detect potential section header in chunk
      const headerMatch = chunkText.match(/^(?:#+\s*([^\n]+)|([A-Z0-9\s]{4,30}:))/m);
      const sectionHeader = headerMatch ? headerMatch[1] || headerMatch[2] : undefined;

      chunks.push({
        chunkId: `${options.documentId}-chunk-${chunkIndex}`,
        documentId: options.documentId,
        chunkIndex,
        content: chunkText.trim(),
        tokenCountEstimate: Math.ceil(chunkText.length / 4),
        startCharIndex: startChar,
        endCharIndex: endChar,
        sectionHeader,
      });

      chunkIndex++;
      if (endChar >= rawText.length) break;
      startChar = endChar - overlapChars;
    }

    return {
      documentId: options.documentId,
      title: options.title,
      rawText,
      mimeType,
      sourceUrl: options.sourceUrl,
      contentHashSha256: hash,
      chunks,
      extractedMetadata: {
        wordCount,
        readingTimeMinutes,
        detectedLanguage: 'en',
        keywords,
      },
    };
  }

  private extractRawText(content: string, mimeType: string): string {
    if (mimeType === 'application/json') {
      try {
        const parsed = JSON.parse(content);
        return JSON.stringify(parsed, null, 2);
      } catch {
        return content;
      }
    }
    // Plaintext / Markdown / CSV
    return content;
  }
}

export class LocalDocumentIngestionEngine implements ILocalDocumentIngestion {
  private readonly ingestedDocs: Map<string, ParsedDocument> = new Map();
  private readonly parser: IDocumentParser;

  constructor(parser?: IDocumentParser) {
    this.parser = parser || new DocumentParser();
  }

  public async ingestFile(input: IngestFileInput): Promise<ParsedDocument> {
    const documentId = `local-doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const parsed = await this.parser.parse(input.content, input.mimeType, {
      documentId,
      title: input.filename,
      sourceUrl: `file://local-storage/${input.filename}`,
    });

    this.ingestedDocs.set(documentId, parsed);
    return parsed;
  }

  public listIngestedDocuments(): readonly ParsedDocument[] {
    return Array.from(this.ingestedDocs.values());
  }

  public getIngestedDocument(documentId: string): ParsedDocument | undefined {
    return this.ingestedDocs.get(documentId);
  }

  public async deleteIngestedDocument(documentId: string): Promise<boolean> {
    return this.ingestedDocs.delete(documentId);
  }
}

/**
 * M2 Intelligence AI - Tokenization Pipeline
 * Stable implementation of ITokenizationPipeline.
 * Implements deterministic subword/whitespace parsing, offset mapping,
 * token truncation, vocabulary lookups, and special tokens management.
 */

import type {
  ITokenizationPipeline,
  SpecialTokensMap,
  Token,
  TokenSequence,
  TokenizationConfig,
} from '../contracts/neural.js';

export class StandardTokenizationPipeline implements ITokenizationPipeline {
  private readonly config: TokenizationConfig;
  private readonly vocab: Map<string, number> = new Map();
  private readonly inverseVocab: Map<number, string> = new Map();

  constructor(customConfig?: Partial<TokenizationConfig>) {
    const defaultSpecialTokens: SpecialTokensMap = {
      padToken: 0,
      unkToken: 1,
      bosToken: 2,
      eosToken: 3,
      sepToken: 4,
      maskToken: 5,
    };

    this.config = {
      vocabSize: 32000,
      maxSequenceLength: 4096,
      lowercase: false,
      specialTokens: customConfig?.specialTokens || defaultSpecialTokens,
      ...customConfig,
    };

    this.initializeVocabulary();
  }

  private initializeVocabulary(): void {
    const specialTokensMap = [
      { token: '[PAD]', id: this.config.specialTokens.padToken },
      { token: '[UNK]', id: this.config.specialTokens.unkToken },
      { token: '[BOS]', id: this.config.specialTokens.bosToken },
      { token: '[EOS]', id: this.config.specialTokens.eosToken },
      { token: '[SEP]', id: this.config.specialTokens.sepToken },
      { token: '[MASK]', id: this.config.specialTokens.maskToken },
    ];

    for (const item of specialTokensMap) {
      this.vocab.set(item.token, item.id);
      this.inverseVocab.set(item.id, item.token);
    }
  }

  /**
   * Deterministic hash token assignment for arbitrary subwords
   * mapping into the vocabulary space [6 .. vocabSize-1].
   */
  private getOrAssignTokenId(tokenStr: string): number {
    const normalized = this.config.lowercase ? tokenStr.toLowerCase() : tokenStr;
    if (this.vocab.has(normalized)) {
      return this.vocab.get(normalized)!;
    }

    // Deterministic polynomial rolling hash
    let hash = 0;
    for (let i = 0; i < normalized.length; i++) {
      hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
    }
    // Offset above special tokens [0..5]
    const assignedId = 6 + (hash % (this.config.vocabSize - 6));
    this.vocab.set(normalized, assignedId);
    if (!this.inverseVocab.has(assignedId)) {
      this.inverseVocab.set(assignedId, normalized);
    }
    return assignedId;
  }

  public encode(text: string): TokenSequence {
    if (!text) {
      return {
        tokens: [],
        tokenIds: [],
        originalText: '',
        totalTokens: 0,
      };
    }

    const tokens: Token[] = [];
    const tokenIds: number[] = [];

    // Regex parsing matching words, punctuation, and whitespaces preserving offsets
    const regex = /(\s+|[a-zA-Z0-9_]+|[^\s\w])/g;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      const matchedStr = match[0];
      const startOffset = match.index;
      const endOffset = startOffset + matchedStr.length;

      // Skip pure spaces for tokenIds while keeping track if needed
      if (/^\s+$/.test(matchedStr)) {
        continue;
      }

      const id = this.getOrAssignTokenId(matchedStr);
      tokens.push({
        id,
        text: matchedStr,
        startOffset,
        endOffset,
        isSpecial: id <= 5,
      });
      tokenIds.push(id);

      if (tokens.length >= this.config.maxSequenceLength) {
        break;
      }
    }

    return {
      tokens,
      tokenIds,
      originalText: text,
      totalTokens: tokens.length,
    };
  }

  public decode(tokenIds: readonly number[]): string {
    const pieces: string[] = [];
    for (const id of tokenIds) {
      const piece = this.inverseVocab.get(id) || `[TOKEN_${id}]`;
      if (id === this.config.specialTokens.padToken) continue;
      pieces.push(piece);
    }
    return pieces.join(' ').replace(/\s+([.,!?;:])/g, '$1');
  }

  public truncate(sequence: TokenSequence, maxTokens: number): TokenSequence {
    if (sequence.tokens.length <= maxTokens) {
      return sequence;
    }

    const truncatedTokens = sequence.tokens.slice(0, maxTokens);
    const truncatedIds = sequence.tokenIds.slice(0, maxTokens);

    return {
      tokens: truncatedTokens,
      tokenIds: truncatedIds,
      originalText: sequence.originalText,
      totalTokens: truncatedTokens.length,
    };
  }

  public countTokens(text: string): number {
    return this.encode(text).totalTokens;
  }

  public getVocabSize(): number {
    return this.config.vocabSize;
  }

  public getSpecialTokens(): SpecialTokensMap {
    return this.config.specialTokens;
  }

  public getConfig(): TokenizationConfig {
    return this.config;
  }
}

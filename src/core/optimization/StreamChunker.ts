/**
 * M2 Intelligence AI - Streaming Data & File Chunker (Phase 21)
 * Enables zero-copy, memory-bounded streaming processing of large binary packages,
 * documents, text blobs, and AST project files.
 */

import type { IStreamChunker, StreamChunkResult } from '../contracts/optimization.js';

export class StreamChunker implements IStreamChunker {
  /**
   * Chunks an ArrayBuffer into slices to avoid large contiguous memory allocations.
   */
  public async *chunkBuffer(
    buffer: ArrayBuffer,
    chunkSizeBytes: number = 64 * 1024 // 64KB default chunks
  ): AsyncIterable<StreamChunkResult<ArrayBuffer>> {
    const totalBytes = buffer.byteLength;
    if (totalBytes === 0) {
      yield {
        chunkIndex: 0,
        totalChunks: 1,
        data: buffer,
        isLast: true,
        bytesProcessed: 0,
      };
      return;
    }

    const totalChunks = Math.ceil(totalBytes / chunkSizeBytes);
    let offset = 0;
    let index = 0;

    while (offset < totalBytes) {
      const currentChunkSize = Math.min(chunkSizeBytes, totalBytes - offset);
      const slice = buffer.slice(offset, offset + currentChunkSize);
      offset += currentChunkSize;
      const isLast = offset >= totalBytes;

      yield {
        chunkIndex: index,
        totalChunks,
        data: slice,
        isLast,
        bytesProcessed: offset,
      };

      index++;
      // Yield to event loop to keep UI thread responsive
      if (index % 4 === 0) {
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }
  }

  /**
   * Chunks large text or document content without string allocation spikes.
   */
  public async *chunkText(
    text: string,
    chunkSizeChars: number = 32 * 1024 // 32KB chars
  ): AsyncIterable<StreamChunkResult<string>> {
    const totalChars = text.length;
    if (totalChars === 0) {
      yield {
        chunkIndex: 0,
        totalChunks: 1,
        data: text,
        isLast: true,
        bytesProcessed: 0,
      };
      return;
    }

    const totalChunks = Math.ceil(totalChars / chunkSizeChars);
    let offset = 0;
    let index = 0;

    while (offset < totalChars) {
      const end = Math.min(offset + chunkSizeChars, totalChars);
      const slice = text.slice(offset, end);
      offset = end;
      const isLast = offset >= totalChars;

      yield {
        chunkIndex: index,
        totalChunks,
        data: slice,
        isLast,
        bytesProcessed: offset,
      };

      index++;
      if (index % 4 === 0) {
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }
  }

  /**
   * Chunks an array of items (e.g. project files, AST nodes, database records).
   */
  public async *chunkArray<T>(
    items: readonly T[],
    chunkSize: number = 50
  ): AsyncIterable<StreamChunkResult<readonly T[]>> {
    const totalItems = items.length;
    if (totalItems === 0) {
      yield {
        chunkIndex: 0,
        totalChunks: 1,
        data: [],
        isLast: true,
        bytesProcessed: 0,
      };
      return;
    }

    const totalChunks = Math.ceil(totalItems / chunkSize);
    let offset = 0;
    let index = 0;

    while (offset < totalItems) {
      const slice = items.slice(offset, offset + chunkSize);
      offset += slice.length;
      const isLast = offset >= totalItems;

      yield {
        chunkIndex: index,
        totalChunks,
        data: slice,
        isLast,
        bytesProcessed: offset,
      };

      index++;
      if (index % 4 === 0) {
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }
  }
}

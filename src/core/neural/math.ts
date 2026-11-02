/**
 * M2 Intelligence AI - Deterministic Mathematical & Tensor Primitives
 * Provides honest, mathematically sound implementations of transformer linear algebra,
 * activations, normalizations, and information-theoretic metrics.
 */

import type { Tensor2D, Tensor3D } from '../contracts/neural.js';

/**
 * Numerically stable Softmax for 1D probability distribution.
 * Subtracts maximum to prevent exponential overflow.
 */
export function softmax(logits: readonly number[]): number[] {
  if (logits.length === 0) return [];
  const maxVal = Math.max(...logits);
  const exps = logits.map((val) => Math.exp(val - maxVal));
  const sumExps = exps.reduce((acc, curr) => acc + curr, 0);
  if (sumExps === 0) {
    return new Array(logits.length).fill(1 / logits.length);
  }
  return exps.map((val) => val / sumExps);
}

/**
 * Vector dot product.
 */
export function dotProduct(a: readonly number[], b: readonly number[]): number {
  const len = Math.min(a.length, b.length);
  let sum = 0;
  for (let i = 0; i < len; i++) {
    sum += a[i] * b[i];
  }
  return sum;
}

/**
 * Matrix multiplication of A [M x K] by B [K x N] -> C [M x N]
 */
export function matMul(a: Tensor2D, b: Tensor2D): Tensor2D {
  if (a.length === 0 || b.length === 0) return [];
  const m = a.length;
  const k = a[0].length;
  const n = b[0].length;

  const result: number[][] = [];
  for (let i = 0; i < m; i++) {
    result[i] = new Array(n).fill(0);
    for (let j = 0; j < n; j++) {
      let sum = 0;
      for (let p = 0; p < k; p++) {
        sum += a[i][p] * (b[p] ? b[p][j] : 0);
      }
      result[i][j] = sum;
    }
  }
  return result;
}

/**
 * Matrix transpose: [M x N] -> [N x M]
 */
export function transpose(matrix: Tensor2D): Tensor2D {
  if (matrix.length === 0) return [];
  const rows = matrix.length;
  const cols = matrix[0].length;
  const result: number[][] = [];
  for (let j = 0; j < cols; j++) {
    result[j] = new Array(rows);
    for (let i = 0; i < rows; i++) {
      result[j][i] = matrix[i][j];
    }
  }
  return result;
}

/**
 * Gaussian Error Linear Unit (GELU) activation function.
 * Approximation: 0.5 * x * (1 + tanh(sqrt(2 / pi) * (x + 0.044715 * x^3)))
 */
export function gelu(x: number): number {
  const sqrt2OverPi = Math.sqrt(2 / Math.PI);
  const cube = 0.044715 * Math.pow(x, 3);
  return 0.5 * x * (1 + Math.tanh(sqrt2OverPi * (x + cube)));
}

/**
 * Rectified Linear Unit (ReLU).
 */
export function relu(x: number): number {
  return Math.max(0, x);
}

/**
 * Layer Normalization across the last dimension.
 * y = (x - mean) / sqrt(variance + epsilon)
 */
export function layerNorm(matrix: Tensor2D, epsilon: number = 1e-5): Tensor2D {
  return matrix.map((row) => {
    if (row.length === 0) return [];
    const mean = row.reduce((acc, val) => acc + val, 0) / row.length;
    const variance =
      row.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / row.length;
    const stdDev = Math.sqrt(variance + epsilon);
    return row.map((val) => (val - mean) / stdDev);
  });
}

/**
 * Adds two matrices element-wise (Residual connection).
 */
export function matrixAdd(a: Tensor2D, b: Tensor2D): Tensor2D {
  const rows = Math.min(a.length, b.length);
  const result: number[][] = [];
  for (let i = 0; i < rows; i++) {
    const cols = Math.min(a[i].length, b[i].length);
    result[i] = new Array(cols);
    for (let j = 0; j < cols; j++) {
      result[i][j] = a[i][j] + b[i][j];
    }
  }
  return result;
}

/**
 * Computes Shannon Entropy: H(P) = -sum(p * ln(p))
 */
export function shannonEntropy(probabilities: readonly number[]): number {
  let entropy = 0;
  for (const p of probabilities) {
    if (p > 1e-12) {
      entropy -= p * Math.log(p);
    }
  }
  return entropy;
}

/**
 * Cosine similarity between two vectors.
 */
export function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return Math.max(-1, Math.min(1, dot / (Math.sqrt(normA) * Math.sqrt(normB))));
}

/**
 * Computes the mean matrix across a 3D tensor (e.g. averaging attention heads).
 */
export function averageAcrossHeads(tensor: Tensor3D): Tensor2D {
  if (tensor.length === 0) return [];
  const numHeads = tensor.length;
  const rows = tensor[0].length;
  const cols = tensor[0][0]?.length || 0;

  const avg: number[][] = [];
  for (let i = 0; i < rows; i++) {
    avg[i] = new Array(cols).fill(0);
    for (let j = 0; j < cols; j++) {
      let sum = 0;
      for (let h = 0; h < numHeads; h++) {
        sum += tensor[h][i][j];
      }
      avg[i][j] = sum / numHeads;
    }
  }
  return avg;
}

/// <reference types="vite/client" />
declare module 'virtual:validators' {
  export function isCompatibility(x: unknown): x is import('./source').Compatibility
  export function isPage(x: unknown): x is import('./source').Page
  export function isScan(x: unknown): x is import('./source').Scan
  export function isAnalysis(x: unknown): x is import('./source').Analysis
  export function isError(x: unknown): x is { code: string; message: string; requestId: string }
}

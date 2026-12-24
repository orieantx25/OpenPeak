declare module 'virtual:articles' {
  export interface ArticleMeta { slug: string; title: string; description: string; date: string; topic: string; companies: string[]; keywords: string[]; minutes: number }
  export const metas: ArticleMeta[]
  export const bodies: Record<string, () => Promise<{ default: string }>>
}

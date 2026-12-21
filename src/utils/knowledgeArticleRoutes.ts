export const KNOWLEDGE_ARTICLES_PATH = '/dashboard/help/knowledge';

export const isKnowledgeArticleSlug = (slug: string): boolean =>
  slug.length > 0 && slug !== '.' && slug !== '..' && !/[/\\?#%\p{Cc}\p{Cf}]/u.test(slug);

export const encodeKnowledgeArticleSlug = (slug: string): string =>
  encodeURIComponent(slug).replace(/[!'()*]/g, (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`);

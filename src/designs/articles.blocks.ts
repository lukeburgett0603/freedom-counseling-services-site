// Articles (Blog Index) design (articles.astro), e.g. /blog.
import { defineBlocks } from '../lib/blocks';

export const ARTICLES_BLOCKS = defineBlocks([
  { section: 'Featured article', key: 'featured.slug', label: 'Article shown first', kind: 'text', fallback: '', from: 'articles', empty: 'The newest article', help: 'Pick your most helpful article, or let the newest one show first.' },
]);

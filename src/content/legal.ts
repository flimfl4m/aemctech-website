// The footer's two legal links. Each appears, with its page, once the owner's text exists in content/legal/.
const files = import.meta.glob('../../content/legal/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
export const LEGAL = [
  { path: '/privacy-policy/', name: 'Privacy policy', md: files['../../content/legal/privacy.md'] },
  { path: '/terms-and-conditions/', name: 'Terms and conditions', md: files['../../content/legal/terms.md'] },
].filter((l) => l.md);

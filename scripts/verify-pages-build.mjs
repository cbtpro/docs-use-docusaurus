import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const baseUrl = '/docs-use-docusaurus/';
const output = path.join(root, 'build');
const sidebar = JSON.parse(fs.readFileSync(path.join(root,
  '.docusaurus/docusaurus-plugin-content-blog/default/blog-post-list-prop-default.json'), 'utf8'));
const publicPosts = sidebar.items.filter(({unlisted}) => !unlisted);
const index = fs.readFileSync(path.join(output, 'blog/index.html'), 'utf8');
const normalize = (value) => {
  const text = value.replaceAll('&amp;', '&').replace(/\/$/, '');
  try {return decodeURIComponent(text);} catch {return text;}
};
const links = new Set(Array.from(index.matchAll(/\bhref=(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g),
  (match) => normalize(match[1] ?? match[2] ?? match[3])));
const errors = [];

for (const {title, permalink} of publicPosts) {
  if (!permalink.startsWith(baseUrl)) {
    errors.push(`${title}: incorrect deployment prefix: ${permalink}`);
    continue;
  }
  const relative = decodeURIComponent(permalink.slice(baseUrl.length));
  if (!fs.existsSync(path.join(output, relative, 'index.html'))) errors.push(`${title}: missing HTML output`);
  if (!links.has(normalize(permalink))) errors.push(`${title}: missing link in the blog index/sidebar`);
}
for (const slug of ['chatgpt-handbook', 'daily-lib-mockito', 'reduce-user-operations-100',
  'spring-message-subscription-transactions-consistency', 'report-export']) {
  if (!publicPosts.some(({permalink}) => normalize(permalink) === `${baseUrl}blog/${slug}`)) {
    errors.push(`Required recent article missing: ${slug}`);
  }
}
if (!publicPosts.length) errors.push('No public blog posts were generated');
if (errors.length) throw new Error(`Refusing to publish an incomplete blog:\n${errors.join('\n')}`);

const revision = execFileSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim();
fs.writeFileSync(path.join(output, 'deployment.json'), JSON.stringify({
  revision, builtAt: new Date().toISOString(), publicBlogPostCount: publicPosts.length,
}, null, 2) + '\n');
console.log(`Verified ${publicPosts.length} public blog posts, their HTML output and index links (${revision}).`);

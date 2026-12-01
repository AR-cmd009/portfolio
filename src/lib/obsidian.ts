import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import matter from 'gray-matter';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import rehypeRaw from 'rehype-raw';
import rehypeSlug from 'rehype-slug';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// The vault is always at D:\obsidian\Websites (the parent of portfolio)
// Use a fixed path based on the known structure
const VAULT_PATH = 'D:\\obsidian\\Websites';

export interface ObsidianFile {
  slug: string;
  filePath: string;
  frontmatter: {
    title: string;
    description?: string;
    date: string;
    updated?: string;
    tags?: string[];
    category?: string;
    draft?: boolean;
    featured?: boolean;
    ogImage?: string;
    canonicalURL?: string;
  };
  content: string;
  htmlContent: string;
  readingTime: number;
  wordCount: number;
}

export interface BlogPost extends ObsidianFile {
  url: string;
}

const BLOG_FOLDER = 'Blog';
const PROJECTS_FOLDER = 'Projects';

function getBlogPath(): string {
  return path.join(VAULT_PATH, BLOG_FOLDER);
}

function getProjectsPath(): string {
  return path.join(VAULT_PATH, PROJECTS_FOLDER);
}

export function getObsidianFiles(folder: string): ObsidianFile[] {
  const folderPath = folder === 'blog' ? getBlogPath() : getProjectsPath();

  if (!fs.existsSync(folderPath)) {
    console.warn(`Obsidian folder not found: ${folderPath}`);
    return [];
  }

  const files = fs.readdirSync(folderPath).filter(f => f.endsWith('.md'));

  return files.map(file => {
    const filePath = path.join(folderPath, file);
    const raw = fs.readFileSync(filePath, 'utf-8');
    const { data, content } = matter(raw);

    const slug = file.replace(/\.md$/, '');
    const wordCount = content.split(/\s+/).filter(Boolean).length;
    const readingTime = Math.ceil(wordCount / 200);

    return {
      slug,
      filePath,
      frontmatter: {
        title: data.title || slug,
        description: data.description,
        date: data.date ? new Date(data.date).toISOString() : new Date().toISOString(),
        updated: data.updated ? new Date(data.updated).toISOString() : undefined,
        tags: data.tags || [],
        category: data.category,
        draft: data.draft || false,
        featured: data.featured || false,
        ogImage: data.ogImage,
        canonicalURL: data.canonicalURL,
      },
      content,
      htmlContent: '',
      readingTime,
      wordCount,
    };
  }).filter(f => !f.frontmatter.draft);
}

export async function processMarkdown(content: string): Promise<string> {
  const processor = unified()
    .use(remarkParse)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeSlug)
    .use(rehypeAutolinkHeadings, { behavior: 'wrap' })
    .use(rehypeStringify);

  const result = await processor.process(content);
  return String(result);
}

export async function getBlogPosts(): Promise<BlogPost[]> {
  const files = getObsidianFiles('blog');

  const posts = await Promise.all(files.map(async file => {
    const htmlContent = await processMarkdown(file.content);
    return {
      ...file,
      htmlContent,
      url: `/blog/${file.slug}`,
    };
  }));

  return posts.sort((a, b) =>
    new Date(b.frontmatter.date).getTime() - new Date(a.frontmatter.date).getTime()
  );
}

export async function getProjectPosts(): Promise<BlogPost[]> {
  const files = getObsidianFiles('projects');

  const posts = await Promise.all(files.map(async file => {
    const htmlContent = await processMarkdown(file.content);
    return {
      ...file,
      htmlContent,
      url: `/projects/${file.slug}`,
    };
  }));

  return posts.sort((a, b) =>
    new Date(b.frontmatter.date).getTime() - new Date(a.frontmatter.date).getTime()
  );
}

export async function getPostBySlug(slug: string, type: 'blog' | 'projects'): Promise<BlogPost | null> {
  const posts = type === 'blog' ? await getBlogPosts() : await getProjectPosts();
  return posts.find(p => p.slug === slug) || null;
}

export async function getAllTags(type: 'blog' | 'projects'): Promise<string[]> {
  const posts = type === 'blog' ? await getBlogPosts() : await getProjectPosts();
  const tags = new Set<string>();
  posts.forEach(post => post.frontmatter.tags?.forEach(tag => tags.add(tag)));
  return Array.from(tags).sort();
}

export async function getPostsByTag(tag: string, type: 'blog' | 'projects'): Promise<BlogPost[]> {
  const posts = type === 'blog' ? await getBlogPosts() : await getProjectPosts();
  return posts.filter(p => p.frontmatter.tags?.includes(tag));
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function generateExcerpt(content: string, maxLength = 160): string {
  const plainText = content
    .replace(/[#*`\[\]()]/g, '')
    .replace(/\n+/g, ' ')
    .trim();

  if (plainText.length <= maxLength) return plainText;
  return plainText.slice(0, maxLength).trim() + '...';
}
import rss from '@astrojs/rss';
import { getBlogPosts } from '../lib/obsidian';

export async function GET(context) {
  const posts = await getBlogPosts();
  return rss({
    title: 'Portfolio Blog',
    description: 'Thoughts on web development, accessibility, performance, and building better software.',
    site: context.site,
    items: posts.map(post => ({
      title: post.frontmatter.title,
      description: post.frontmatter.description,
      link: post.url,
      pubDate: new Date(post.frontmatter.date),
      categories: post.frontmatter.tags,
      author: 'Web Developer',
      guid: post.url,
    })),
    customData: `<language>en-us</language>`,
  });
}
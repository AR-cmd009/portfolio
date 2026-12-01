import { getBlogPosts, getProjectPosts } from '../lib/obsidian';

export async function GET({ site }) {
  const blogPosts = await getBlogPosts();
  const projectPosts = await getProjectPosts();

  const staticPages = [
    { url: '/', changefreq: 'weekly', priority: 1.0 },
    { url: '/about', changefreq: 'monthly', priority: 0.8 },
    { url: '/projects', changefreq: 'weekly', priority: 0.9 },
    { url: '/blog', changefreq: 'daily', priority: 0.9 },
    { url: '/contact', changefreq: 'monthly', priority: 0.7 },
  ];

  const blogUrls = blogPosts.map(post => ({
    url: post.url,
    lastmod: post.frontmatter.updated || post.frontmatter.date,
    changefreq: 'monthly',
    priority: 0.7,
  }));

  const projectUrls = projectPosts.map(post => ({
    url: post.url,
    lastmod: post.frontmatter.updated || post.frontmatter.date,
    changefreq: 'monthly',
    priority: 0.7,
  }));

  const allUrls = [...staticPages, ...blogUrls, ...projectUrls];

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${allUrls.map(page => `  <url>
    <loc>${new URL(page.url, site).href}</loc>
    <lastmod>${new Date(page.lastmod || Date.now()).toISOString().split('T')[0]}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
    <xhtml:link rel="alternate" hreflang="en" href="${new URL(page.url, site).href}" />
  </url>`).join('\n')}
</urlset>`;

  return new Response(sitemap, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
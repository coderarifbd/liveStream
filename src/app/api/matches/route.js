import { prisma } from '@/lib/db';
import { checkAdminAuth } from '@/lib/auth';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const categorySlug = searchParams.get('category');
    const status = searchParams.get('status');

    const where = {};
    if (categorySlug) {
      where.category = { slug: categorySlug };
    }
    if (status) {
      where.status = status;
    }

    const matches = await prisma.match.findMany({
      where,
      include: {
        category: true
      },
      orderBy: [
        { isPinned: 'desc' },
        { priority: 'asc' },
        { createdAt: 'desc' }
      ]
    });

    return new Response(JSON.stringify(matches), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to fetch matches', details: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

function generateSlug(title) {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // remove non-word chars
    .replace(/[\s_-]+/g, '-') // replace spaces/dashes with a single dash
    .replace(/^-+|-+$/g, ''); // trim leading/trailing dashes
}

export async function POST(request) {
  try {
    const isAuthenticated = await checkAdminAuth();
    if (!isAuthenticated) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const { title, streamUrl, referer, thumbnail, bannerUrl, status, categoryId, isEmbed, embedCode, useProxy, priority, isPinned, slug } = await request.json();

    if (!title || (!streamUrl && !embedCode) || !categoryId) {
      return new Response(JSON.stringify({ error: 'Title, stream URL/embed code, and category are required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const catId = parseInt(categoryId, 10);
    if (isNaN(catId)) {
      return new Response(JSON.stringify({ error: 'Invalid category ID' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const finalSlug = slug && slug.trim() 
      ? slug.trim().toLowerCase().replace(/[\s_]+/g, '-') 
      : generateSlug(title);

    const match = await prisma.match.create({
      data: {
        title: title.trim(),
        streamUrl: streamUrl ? streamUrl.trim() : '',
        referer: referer ? referer.trim() : null,
        thumbnail: thumbnail ? thumbnail.trim() : null,
        bannerUrl: bannerUrl ? bannerUrl.trim() : null,
        slug: finalSlug,
        status: status || 'live',
        categoryId: catId,
        isEmbed: !!isEmbed,
        embedCode: embedCode ? embedCode.trim() : null,
        useProxy: useProxy !== undefined ? !!useProxy : true,
        priority: priority !== undefined ? parseInt(priority, 10) || 0 : 0,
        isPinned: !!isPinned
      },
      include: {
        category: true
      }
    });

    return new Response(JSON.stringify(match), {
      status: 201,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return new Response(JSON.stringify({ error: 'This URL slug is already in use. Please choose another one.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    return new Response(JSON.stringify({ error: 'Failed to create match', details: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

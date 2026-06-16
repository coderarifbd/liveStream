import { prisma } from '@/lib/db';
import { checkAdminAuth } from '@/lib/auth';

// Initialize in-memory match details cache
if (!global.matchCache) {
  global.matchCache = {};
}

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const matchId = parseInt(id, 10);

    let match;
    if (!isNaN(matchId)) {
      // Serve from cache if available (numeric ID path)
      if (global.matchCache && global.matchCache[matchId]) {
        return new Response(JSON.stringify(global.matchCache[matchId]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      // Fetch by numeric ID
      match = await prisma.match.findUnique({
        where: { id: matchId },
        include: { category: true }
      });
    } else {
      // Fetch by slug (user-friendly URL)
      match = await prisma.match.findUnique({
        where: { slug: id },
        include: { category: true }
      });
    }

    if (!match) {
      return new Response(JSON.stringify({ error: 'Match not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Cache under both numeric ID and slug for fast re-access
    if (!global.matchCache) global.matchCache = {};
    global.matchCache[match.id] = match;

    return new Response(JSON.stringify(match), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to fetch match details', details: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

export async function PUT(request, { params }) {
  try {
    const isAuthenticated = await checkAdminAuth();
    if (!isAuthenticated) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const { id } = await params;
    const matchId = parseInt(id, 10);
    if (isNaN(matchId)) {
      return new Response(JSON.stringify({ error: 'Invalid ID' }), {
        status: 400,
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

    // Build slug: use provided slug, or keep existing if not provided
    const updateData = {
      title: title.trim(),
      streamUrl: streamUrl ? streamUrl.trim() : '',
      referer: referer ? referer.trim() : null,
      thumbnail: thumbnail ? thumbnail.trim() : null,
      bannerUrl: bannerUrl ? bannerUrl.trim() : null,
      status: status || 'live',
      category: { connect: { id: catId } },
      isEmbed: !!isEmbed,
      embedCode: embedCode ? embedCode.trim() : null,
      useProxy: useProxy !== undefined ? !!useProxy : true,
      priority: priority !== undefined ? parseInt(priority, 10) || 0 : 0,
      isPinned: !!isPinned
    };

    // Only update slug if explicitly provided
    if (slug !== undefined) {
      if (slug && slug.trim()) {
        updateData.slug = slug.trim().toLowerCase().replace(/[\s_]+/g, '-').replace(/[^a-z0-9-]/g, '');
      }
      // If slug is empty string, don't update it (keep existing slug)
    }

    const updatedMatch = await prisma.match.update({
      where: { id: matchId },
      data: updateData,
      include: { category: true }
    });

    // Update the in-memory cache with the fresh values
    if (!global.matchCache) global.matchCache = {};
    global.matchCache[matchId] = updatedMatch;

    return new Response(JSON.stringify(updatedMatch), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return new Response(JSON.stringify({ error: 'This URL slug is already in use. Please choose another one.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    if (error.code === 'P2025') {
      return new Response(JSON.stringify({ error: 'Match not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    return new Response(JSON.stringify({ error: 'Failed to update match', details: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

export async function DELETE(request, { params }) {
  try {
    const isAuthenticated = await checkAdminAuth();
    if (!isAuthenticated) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const { id } = await params;
    const matchId = parseInt(id, 10);
    if (isNaN(matchId)) {
      return new Response(JSON.stringify({ error: 'Invalid ID' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    await prisma.match.delete({
      where: { id: matchId }
    });

    // Invalidate/delete the cached match and chat details
    delete global.matchCache[matchId];
    if (global.chatCache && global.chatCache[matchId]) {
      delete global.chatCache[matchId];
    }
    if (global.activeViewers && global.activeViewers[matchId]) {
      delete global.activeViewers[matchId];
    }

    return new Response(JSON.stringify({ message: 'Match deleted successfully' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return new Response(JSON.stringify({ error: 'Match not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    return new Response(JSON.stringify({ error: 'Failed to delete match', details: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

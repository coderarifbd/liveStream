import { prisma } from '@/lib/db';
import { checkAdminAuth } from '@/lib/auth';

// Initialize in-memory chat cache
if (!global.chatCache) {
  global.chatCache = {};
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const matchIdStr = searchParams.get('matchId');
    
    if (!matchIdStr) {
      return new Response(JSON.stringify({ error: 'matchId is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const matchId = parseInt(matchIdStr, 10);
    if (isNaN(matchId)) {
      return new Response(JSON.stringify({ error: 'Invalid matchId' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Serve from cache if available
    if (global.chatCache[matchId]) {
      return new Response(JSON.stringify(global.chatCache[matchId]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Otherwise, fetch from DB once, cache, and return
    const messages = await prisma.chatMessage.findMany({
      where: { matchId },
      orderBy: { createdAt: 'desc' },
      take: 50
    });

    messages.reverse();
    global.chatCache[matchId] = messages;

    return new Response(JSON.stringify(messages), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to fetch chat messages', details: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { username, text, matchId } = body;

    if (!text || !text.trim() || !matchId) {
      return new Response(JSON.stringify({ error: 'Text and matchId are required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const parsedMatchId = parseInt(matchId, 10);
    if (isNaN(parsedMatchId)) {
      return new Response(JSON.stringify({ error: 'Invalid matchId' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check if the request is from an admin session
    const isAdmin = await checkAdminAuth();

    // Create message object instantly to push to cache
    const newMsgData = {
      id: `m_${Math.random().toString(36).substring(2, 11)}_${Date.now()}`,
      username: isAdmin ? 'Admin' : (username ? username.trim().substring(0, 30) : 'Guest'),
      text: text.trim().substring(0, 500),
      matchId: parsedMatchId,
      isAdmin,
      createdAt: new Date()
    };

    // Update in-memory cache immediately (ensures zero latency for users)
    if (!global.chatCache[parsedMatchId]) {
      global.chatCache[parsedMatchId] = [];
    }
    global.chatCache[parsedMatchId].push(newMsgData);
    if (global.chatCache[parsedMatchId].length > 50) {
      global.chatCache[parsedMatchId].shift(); // Keep only last 50
    }

    // Write to database in the background (asynchronously) to prevent blocking the HTTP response
    prisma.chatMessage.create({
      data: {
        id: newMsgData.id,
        username: newMsgData.username,
        text: newMsgData.text,
        matchId: newMsgData.matchId,
        isAdmin: newMsgData.isAdmin,
        createdAt: newMsgData.createdAt
      }
    }).then(async () => {
      // Background prune: Only keep last 200 messages for this match
      try {
        const count = await prisma.chatMessage.count({
          where: { matchId: parsedMatchId }
        });
        if (count > 200) {
          const oldest = await prisma.chatMessage.findMany({
            where: { matchId: parsedMatchId },
            orderBy: { createdAt: 'asc' },
            take: count - 200
          });
          if (oldest.length > 0) {
            await prisma.chatMessage.deleteMany({
              where: { id: { in: oldest.map(m => m.id) } }
            });
          }
        }
      } catch (pruneError) {
        console.error('Failed to prune chat messages:', pruneError);
      }
    }).catch(err => {
      console.error('Failed to save message to SQLite:', err);
    });

    return new Response(JSON.stringify(newMsgData), {
      status: 201,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to create chat message', details: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

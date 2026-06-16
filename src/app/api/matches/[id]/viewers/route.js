export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const matchId = parseInt(id, 10);
    if (isNaN(matchId)) {
      return new Response(JSON.stringify({ error: 'Invalid ID' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const { clientId } = await request.json();
    if (!clientId) {
      return new Response(JSON.stringify({ error: 'Client ID is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Initialize global store if not present
    if (!global.activeViewers) {
      global.activeViewers = {};
    }
    if (!global.activeViewers[matchId]) {
      global.activeViewers[matchId] = {};
    }

    // Record the current heartbeat timestamp
    global.activeViewers[matchId][clientId] = Date.now();

    // Clean up expired sessions (older than 15 seconds)
    const now = Date.now();
    const expiryWindow = 15000; // 15s heartbeat window
    
    Object.keys(global.activeViewers[matchId]).forEach(cId => {
      if (now - global.activeViewers[matchId][cId] > expiryWindow) {
        delete global.activeViewers[matchId][cId];
      }
    });

    const activeCount = Object.keys(global.activeViewers[matchId]).length;

    // Return the unique viewer count (at least 1, representing the current client)
    return new Response(JSON.stringify({ viewerCount: Math.max(1, activeCount) }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: 'Failed to record session', details: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

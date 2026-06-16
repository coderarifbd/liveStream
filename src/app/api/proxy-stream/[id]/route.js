import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(request, { params }) {
  // Allow fetching streams from servers with invalid/expired SSL certificates
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

  try {
    const { id } = await params;
    const matchId = parseInt(id, 10);
    
    if (isNaN(matchId)) {
      return new NextResponse('Invalid Match ID', { status: 400 });
    }

    const match = await prisma.match.findUnique({
      where: { id: matchId }
    });

    if (!match || !match.streamUrl) {
      return new NextResponse('Match stream not found', { status: 404 });
    }

    const headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    };

    if (match.referer) {
      headers['Referer'] = match.referer;
    }

    const response = await fetch(match.streamUrl, {
      headers: headers
    });

    if (!response.ok) {
      return new NextResponse(`Upstream error: ${response.status} ${response.statusText}`, { status: response.status });
    }

    const responseHeaders = new Headers(response.headers);
    responseHeaders.set('Access-Control-Allow-Origin', '*');
    
    // Explicitly handle content type if it's FLV
    if (match.streamUrl.includes('.flv') && !responseHeaders.has('Content-Type')) {
      responseHeaders.set('Content-Type', 'video/x-flv');
    }

    return new NextResponse(response.body, {
      status: response.status,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error("Proxy error:", error);
    return new NextResponse(JSON.stringify({ error: 'Internal Proxy Error', details: error.message, stack: error.stack }), { 
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

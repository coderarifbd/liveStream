import { NextResponse } from 'next/server';

export async function GET(request) {
  // রিকোয়েস্ট থেকে ভিডিও URL টি বের করে আনা হচ্ছে
  const { searchParams } = new URL(request.url);
  const streamUrl = searchParams.get('url');
  
  if (!streamUrl) {
    return new NextResponse('Missing url parameter', { status: 400 });
  }

  try {
    // এখানে আমরা টার্গেট সার্ভারে রিকোয়েস্ট পাঠাচ্ছি ফেক Referer দিয়ে
    const response = await fetch(streamUrl, {
      headers: {
        'Referer': 'https://soco.buzzscorelinez.com/', // এই Referer এর কারণেই ব্লক হবে না
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });

    // টার্গেট সার্ভার থেকে আসা ভিডিও স্ট্রিমটি সরাসরি ক্লায়েন্টে (ব্রাউজারে) পাঠিয়ে দেওয়া হচ্ছে
    return new NextResponse(response.body, {
      status: response.status,
      headers: {
        'Content-Type': response.headers.get('content-type') || 'video/x-flv',
        'Access-Control-Allow-Origin': '*', // CORS এরর দূর করার জন্য
      },
    });
  } catch (error) {
    console.error("Proxy error:", error);
    return new NextResponse('Error fetching stream', { status: 500 });
  }
}
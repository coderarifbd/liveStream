import { checkAdminAuth } from '@/lib/auth';
import fs from 'fs/promises';
import path from 'path';

export const dynamic = 'force-dynamic';

const settingsPath = path.join(process.cwd(), 'settings.json');

// Initialize in-memory settings cache
if (!global.siteSettings) {
  global.siteSettings = null;
}

async function getSettings() {
  try {
    const data = await fs.readFile(settingsPath, 'utf8');
    const parsed = JSON.parse(data);
    global.siteSettings = parsed;
    return parsed;
  } catch (error) {
    // Return default settings if file doesn't exist
    const defaults = {
      fifaLink: "/?search=fifa",
      telegramLink: "https://t.me/cricfootlivematch",
      monetagDirectLink: "https://omg10.com/4/11149632",
      cloudflareWorkerUrl: ""
    };
    global.siteSettings = defaults;
    return defaults;
  }
}

export async function GET() {
  try {
    const settings = await getSettings();
    return new Response(JSON.stringify(settings), {
      status: 200,
      headers: { 
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to fetch settings', details: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

export async function PUT(request) {
  try {
    const isAuthenticated = await checkAdminAuth();
    if (!isAuthenticated) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const body = await request.json();
    const { fifaLink, telegramLink, monetagDirectLink, cloudflareWorkerUrl } = body;

    // Validate inputs
    if (!fifaLink || !telegramLink || !monetagDirectLink) {
      return new Response(JSON.stringify({ error: 'All links are required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const newSettings = {
      fifaLink: fifaLink.trim(),
      telegramLink: telegramLink.trim(),
      monetagDirectLink: monetagDirectLink.trim(),
      cloudflareWorkerUrl: cloudflareWorkerUrl ? cloudflareWorkerUrl.trim() : ""
    };

    // Save to file
    await fs.writeFile(settingsPath, JSON.stringify(newSettings, null, 2), 'utf8');
    
    // Update memory cache
    global.siteSettings = newSettings;

    return new Response(JSON.stringify(newSettings), {
      status: 200,
      headers: { 
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store'
      }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Failed to update settings', details: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}


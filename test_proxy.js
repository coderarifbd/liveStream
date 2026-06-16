const { fetch, Agent } = require('undici');

const url = "https://live3.procdnlive.com/livecdn/channel1.flv?auth_key=3000001781391912-0-0-16d34f764784162537363642be365005";
const referer = "https://soco.buzzscorelinez.com/";

async function testFetch() {
  try {
    const agent = new Agent({
      connect: { rejectUnauthorized: false }
    });

    const response = await fetch(url, {
      headers: {
        'Referer': referer,
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      dispatcher: agent
    });
    console.log("Status:", response.status);
    console.log("Headers:", response.headers);
    process.exit(0);
  } catch (error) {
    console.error("Fetch error:", error);
  }
}

testFetch();

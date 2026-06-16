const urls = [
  "https://tv.cdn.xsg.ge/gpb-1tv/index.m3u8",
  "https://30a-tv.com/feeds/vidaa/golf.m3u8",
  "http://88.212.15.27/live/test_rtvs_sport_hevc/playlist.m3u8",
  "https://imn-live.esite-lab.com/hls/iraqia-sports-1.m3u8"
];

async function testAll() {
  for (let url of urls) {
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: { 'Origin': 'http://localhost:3000' }
      });
      console.log(`URL: ${url}`);
      console.log(`Status: ${response.status}`);
      console.log(`CORS: ${response.headers.get('access-control-allow-origin')}\n`);
    } catch(err) {
      console.log(`URL: ${url} -> ERROR\n`);
    }
  }
}

testAll();

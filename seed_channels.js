const Database = require('better-sqlite3');
const db = new Database('dev.db');

try {
    // 1. Create categories if they don't exist
    const categories = [
        { name: 'Bangla TV', slug: 'bangla-tv' },
        { name: 'Hindi TV', slug: 'hindi-tv' },
        { name: 'Music TV', slug: 'music' }
    ];

    const insertCategory = db.prepare('INSERT OR IGNORE INTO Category (name, slug) VALUES (?, ?)');
    categories.forEach(cat => {
        insertCategory.run(cat.name, cat.slug);
    });

    console.log('Categories upserted successfully.');

    // 2. Fetch category IDs
    const getCategory = db.prepare('SELECT id FROM Category WHERE slug = ?');
    const banglaId = getCategory.get('bangla-tv').id;
    const hindiId = getCategory.get('hindi-tv').id;
    const musicId = getCategory.get('music').id;

    // 3. Clear old TV channels to avoid duplicates during multiple seeds
    db.prepare('DELETE FROM Match WHERE categoryId IN (?, ?, ?)').run(banglaId, hindiId, musicId);

    // 4. Seed Channels
    const channels = [
        // Bangla TV
        {
            title: 'ABP Ananda News Live',
            streamUrl: 'https://d2l4ar6y3mrs4k.cloudfront.net/live-streaming/ananda-livetv/master.m3u8',
            referer: '',
            thumbnail: 'https://jiotvimages.cdn.jio.com/dare_images/images/ABP_Ananda.png',
            status: 'live',
            isEmbed: 0,
            embedCode: '',
            useProxy: 0,
            categoryId: banglaId
        },
        {
            title: 'ATN News Live',
            streamUrl: 'https://bozztv.com/rongo/rongo-ATNNews/index.m3u8',
            referer: '',
            thumbnail: 'https://i.imgur.com/4qZQKjo.png',
            status: 'live',
            isEmbed: 0,
            embedCode: '',
            useProxy: 0,
            categoryId: banglaId
        },
        {
            title: 'Bangla Vision Live',
            streamUrl: 'https://owrcovcrpy.gpcdn.net/bpk-tv/1715/output/index.m3u8',
            referer: '',
            thumbnail: 'https://i.imgur.com/nCWgp38.png',
            status: 'live',
            isEmbed: 0,
            embedCode: '',
            useProxy: 0,
            categoryId: banglaId
        },
        {
            title: 'Boishakhi TV Live',
            streamUrl: 'https://tvsen6.aynaott.com/boishakhitv/index.m3u8',
            referer: '',
            thumbnail: 'https://i.imgur.com/gxL05Y4.png',
            status: 'live',
            isEmbed: 0,
            embedCode: '',
            useProxy: 0,
            categoryId: banglaId
        },
        // Hindi TV
        {
            title: 'Aaj Tak News HD Live',
            streamUrl: 'https://feeds.intoday.in/aajtak/api/aajtakhd/master.m3u8',
            referer: '',
            thumbnail: 'https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_AAJ_TAK/images/LOGO_HD/image.png',
            status: 'live',
            isEmbed: 0,
            embedCode: '',
            useProxy: 0,
            categoryId: hindiId
        },
        // Music TV
        {
            title: '9XM Music HD Live',
            streamUrl: 'https://9xjio.wiseplayout.com/9XM/master.m3u8',
            referer: '',
            thumbnail: 'https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_9XM/images/LOGO_HD/image.png',
            status: 'live',
            isEmbed: 0,
            embedCode: '',
            useProxy: 0,
            categoryId: musicId
        },
        {
            title: '9X Jalwa Hits Live',
            streamUrl: 'https://b.jsrdn.com/strm/channels/9xjalwa/master.m3u8',
            referer: '',
            thumbnail: 'https://xstreamcp-assets-msp.streamready.in/assets/LIVETV/LIVECHANNEL/LIVETV_LIVETVCHANNEL_9X_JALWA/images/LOGO_HD/image.png',
            status: 'live',
            isEmbed: 0,
            embedCode: '',
            useProxy: 0,
            categoryId: musicId
        }
    ];

    const insertChannel = db.prepare(`
        INSERT INTO Match (title, streamUrl, referer, thumbnail, status, isEmbed, embedCode, useProxy, categoryId, createdAt, updatedAt)
        VALUES (@title, @streamUrl, @referer, @thumbnail, @status, @isEmbed, @embedCode, @useProxy, @categoryId, datetime('now'), datetime('now'))
    `);

    db.transaction(() => {
        channels.forEach(ch => {
            insertChannel.run(ch);
        });
    })();

    console.log('Channels seeded successfully!');

} catch (err) {
    console.error(err);
} finally {
    db.close();
}

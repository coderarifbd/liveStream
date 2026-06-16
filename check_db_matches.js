const Database = require('better-sqlite3');
const db = new Database('dev.db');

try {
    const matches = db.prepare('SELECT * FROM Match').all();
    console.log(`Total matches in DB: ${matches.length}`);
    matches.forEach(m => {
        console.log(`\nMatch ID: ${m.id}`);
        console.log(`Title: ${m.title}`);
        console.log(`Stream URL: ${m.streamUrl}`);
        console.log(`Is Embed: ${m.isEmbed}`);
        if (m.isEmbed) {
            console.log(`Embed Code:\n${m.embedCode}`);
        }
    });
} catch (err) {
    console.error(err);
} finally {
    db.close();
}

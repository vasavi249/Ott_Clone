const fs = require('fs');
const path = require('path');

const dir = 'c:\\Users\\gorla\\Desktop\\ott_clone';
const files = fs.readdirSync(dir);

files.forEach(file => {
    if (file.endsWith('.html')) {
        const filePath = path.join(dir, file);
        let content = fs.readFileSync(filePath, 'utf8');
        content = content.replace(/STREAM FLIX<span class="logo-dot"><\/span>/g, 'GV FLIX<span class="logo-dot"></span>');
        fs.writeFileSync(filePath, content, 'utf8');
    }
});

const storagePath = path.join(dir, 'js', 'storage.js');
let storageContent = fs.readFileSync(storagePath, 'utf8');
storageContent = storageContent.replace(/videoUrl:\s*"https:\/\/[^"]+"/g, 'videoUrl: "https://www.youtube.com/watch?v=TcMBFSGVi1c"'); // Avengers Endgame Trailer
fs.writeFileSync(storagePath, storageContent, 'utf8');

console.log('Update complete.');

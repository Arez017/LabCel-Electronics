// Junta todo en un solo archivo para pasarlo al celular:  node armar.mjs
import { readFileSync, writeFileSync } from 'node:fs';
let h = readFileSync('index.html', 'utf8');
h = h.replace(/<link rel="stylesheet" href="([^"]+)">/, (_, f) => '<style>\n' + readFileSync(f, 'utf8') + '</style>');
h = h.replace(/<script src="([^"]+)"><\/script>/g, (_, f) => '<script>\n' + readFileSync(f, 'utf8') + '</script>');
writeFileSync('LabCel-Electronics.html', h);
console.log('Listo: LabCel-Electronics.html', Math.round(h.length / 1024) + ' KB');

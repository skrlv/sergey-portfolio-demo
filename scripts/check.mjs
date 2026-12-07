import { readFile, readdir, access } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { projects, categories } from '../src/projects.mjs';
import config from '../site.config.mjs';
const assert = (ok,message) => { if (!ok) throw new Error(message); };
const ids = new Set();
for (const p of projects) {
  assert(/^[a-z0-9-]+$/.test(p.id) && !ids.has(p.id), `Invalid/duplicate id: ${p.id}`); ids.add(p.id);
  assert(categories.some(([id])=>id===p.category), `Unknown category ${p.id}`);
  for (const key of ['name','subtitle','category','type','image','description','task','boundary']) assert(typeof p[key]==='string'&&p[key].trim(), `${p.id}: missing ${key}`);
  for (const key of ['scope','scenario']) assert(Array.isArray(p[key])&&p[key].length,`${p.id}: missing ${key}`);
  assert(new URL(p.repo).protocol === 'https:',`${p.id}: HTTPS repository required`);
  if (p.url) assert(new URL(p.url).protocol === 'https:',`${p.id}: HTTPS demo required`);
  else assert(p.instructions && new URL(p.instructions).protocol === 'https:',`${p.id}: local launch instructions required without demo`);
  if (p.instructions) assert(new URL(p.instructions).protocol === 'https:',`${p.id}: HTTPS instructions required`);
  for (const key of ['version','verifiedAt','verificationNote','modeLabel']) assert(typeof p[key] === 'string' && p[key].trim(),`${p.id}: missing verification ${key}`);
  if (p.commit) assert(/^[a-f0-9]{40}$/.test(p.commit),`${p.id}: full source commit required`);
  await access(`assets/projects/${p.image}`);
}
const dist = resolve('dist');
async function walk(dir) { const out=[]; for(const e of await readdir(dir,{withFileTypes:true})){const file=resolve(dir,e.name);if(e.isDirectory())out.push(...await walk(file));else out.push(file);} return out; }
const files = await walk(dist); let links=0; let pages=0;
for (const file of files.filter(f=>f.endsWith('.html'))) {
  const html = await readFile(file,'utf8'); pages++;
  assert(!/(?:file:\/\/|\/Users\/|localhost(?::|\/)|127\.0\.0\.1)/i.test(html),`${file}: private/local path in public HTML`);
  assert((html.match(/<h1[\s>]/g)||[]).length===1, `${file}: exactly one h1`);
  assert(html.includes('lang="ru"'),`${file}: language`);
  assert(html.includes('name="viewport"'),`${file}: viewport`);
  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const raw=match[1];
    if (/^(?:https?:|mailto:|data:)/.test(raw)) continue;
    const [resource,hash] = raw.split('#');
    const path = resource.split('?')[0];
    let target = path ? (path.startsWith('/') ? resolve(dist,'.'+path.replace(new URL(config.publicUrl).pathname.replace(/\/$/,''),'')) : resolve(dirname(file),path)) : file;
    if (path?.endsWith('/')) target = resolve(target,'index.html');
    await access(target).catch(()=>{throw new Error(`${file}: missing ${raw} (${target})`);}); links++;
    if(hash){const targetHtml=await readFile(target,'utf8');assert(targetHtml.includes(`id="${hash}"`),`${file}: missing anchor ${raw}`);}
  }
  for (const img of html.matchAll(/<img\b[^>]*>/g)) assert(/alt="[^"]+"/.test(img[0]),`${file}: image alt`);
}
console.log(`PASS: ${projects.length} project records; ${pages} pages; ${links} local references and anchors; images, heading and mobile metadata.`);

for(const name of ['cases.json','release.json']){const raw=await readFile(`dist/${name}`,'utf8');assert(!/(?:file:\/\/|\/Users\/|localhost(?::|\/)|127\.0\.0\.1)/i.test(raw),`${name}: private/local path`);JSON.parse(raw);}

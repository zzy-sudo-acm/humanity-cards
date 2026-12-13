import { createServer } from 'vite';
import { createHash } from 'node:crypto';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const vite = await createServer({appType:'custom',server:{middlewareMode:true,hmr:false}});
try {
  const { CHARACTER_CATALOG } = await vite.ssrLoadModule('/src/data/charactersCatalog.ts');
  const { CharacterCard3D } = await vite.ssrLoadModule('/src/components/CharacterCard3D.tsx');
  const { resolveCharacterCardCraft } = await vite.ssrLoadModule('/src/cards/cardCraftRegistry.ts');
  const portraits = new Set(CHARACTER_CATALOG.map(c=>c.portraitUrl.slice(2)));
  const unused = readdirSync('public',{recursive:true}).map(f=>f.replaceAll('\\','/'))
    .filter(f=>/\.(jpg|webp|svg|png)$/.test(f) && !portraits.has(f));
  assert.deepEqual(unused,[]);
  const hashes = new Set([...portraits].map(file=>createHash('sha256').update(readFileSync('public/'+file)).digest('hex')));
  console.log('Portrait paths / unique hashes', portraits.size, hashes.size);
  let count = 0;
  const digest = createHash('sha256');
  for (const character of CHARACTER_CATALOG) {
    if (character.rarity==='UR') assert.equal(resolveCharacterCardCraft(character).id,character.cardCraftId);
    for (const finish of character.rarity==='SSR' ? ['standard','holo','gilded'] : [character.rarity==='EX'?'anomaly':'standard']) {
      for (const thumbnail of [false,true]) {
        const html = renderToStaticMarkup(createElement(CharacterCard3D,{
          character,finish,thumbnail,flipped:false,onFlipChange:()=>{},
        }));
        assert.ok(html.includes(character.portraitUrl));
        digest.update(html);
        count++;
      }
    }
  }
  const hash = digest.digest('hex');
  console.log(count,'renders SHA256',hash);
  if (process.argv[2]) assert.equal(hash, process.argv[2]);
} finally { await vite.close(); }

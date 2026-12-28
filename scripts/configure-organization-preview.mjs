import { readFile, mkdir, writeFile, stat } from 'node:fs/promises';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';
import { makeOrganizationPreview } from '../lib/learning/organization-preview.mjs';

const root = new URL('../', import.meta.url);
function logoExtension(data) {
  if (data.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return 'png';
  if (data.subarray(0, 3).equals(Buffer.from([255,216,255]))) return 'jpg';
  if (data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  throw new Error('Use a PNG, JPEG, or WebP logo.');
}

try {
  const { values } = parseArgs({
    options:{
      name:{type:'string'}, course:{type:'string',multiple:true}, slug:{type:'string'},
      primary:{type:'string'}, accent:{type:'string'}, logo:{type:'string'}, help:{type:'boolean'},
    },
  });
  if (values.help) {
    console.log('Usage: yarn preview:organization --name "Organization" --course "Course title" [--course another-slug] [--slug org] [--primary "#263d52"] [--accent "#d9b45e"] [--logo ./logo.png]');
  } else {
    let preview = makeOrganizationPreview({ ...values, logo:null, courses:values.course });
    if (values.logo) {
      if ((await stat(values.logo)).size > 2 * 1024 * 1024) throw new Error('Choose a logo under 2 MB.');
      const data = await readFile(values.logo);
      const logo = `/organization-preview/${preview.slug}/logo.${logoExtension(data)}`;
      preview = makeOrganizationPreview({ ...preview, logo });
      const asset = new URL(`public${logo}`, root);
      await mkdir(dirname(asset.pathname), { recursive:true });
      await writeFile(asset, data);
    }
    await writeFile(new URL('config/organization-preview.json', root), JSON.stringify(preview, null, 2)+'\n');
    console.log(`Preview configured at /organization-preview/${preview.slug}`);
    for (const course of preview.courses) console.log(`  ${course}`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

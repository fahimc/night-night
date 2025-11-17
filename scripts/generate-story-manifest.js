const fs = require('fs');
const path = require('path');

const storiesDir = path.resolve(__dirname, '../assets/stories');
const manifestPath = path.join(storiesDir, 'manifest.ts');

function resolveAsset(slug, prefix, uriOverride) {
  if (uriOverride) {
    return { source: `{ uri: ${JSON.stringify(uriOverride)} }`, kind: 'uri' };
  }

  const storyFolder = path.join(storiesDir, slug);
  if (!fs.existsSync(storyFolder)) {
    throw new Error(`Missing folder for story ${slug}`);
  }

  const files = fs.readdirSync(storyFolder);
  const file = files.find((name) => name.startsWith(prefix + '.'));
  if (file) {
    return { source: `require('./${slug}/${file}')`, kind: 'file' };
  }

  throw new Error(`Missing ${prefix}.* asset or ${prefix}Uri for ${slug}`);
}

function buildManifest() {
  if (!fs.existsSync(storiesDir)) {
    console.warn('No stories directory found');
    return [];
  }

  const storyFolders = fs
    .readdirSync(storiesDir)
    .filter((entry) => fs.statSync(path.join(storiesDir, entry)).isDirectory());

  const entries = storyFolders.map((slug) => {
    const metaPath = path.join(storiesDir, slug, 'meta.json');
    if (!fs.existsSync(metaPath)) {
      throw new Error(`Missing meta.json for story ${slug}`);
    }
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
    const cover = resolveAsset(slug, 'cover', meta.coverUri);
    const audio = resolveAsset(slug, 'audio', meta.audioUri);

    return { slug, meta, cover, audio };
  });

  const manifest = `// AUTO-GENERATED FILE. DO NOT EDIT.
// Run \"npm run generate:stories\" to rebuild after adding new audio folders.
export interface StoryEntry {\n  slug: string;\n  title: string;\n  subtitle: string;\n  duration: string;\n  category: string;\n  narrator: string;\n  tone: string;\n  accent: string;\n  cover: any;\n  audio: any;\n}\n\nexport const storyManifest: StoryEntry[] = [\n${entries
    .map((entry) => {
      const meta = entry.meta;
      return `  {\n    slug: '${entry.slug}',\n    title: ${JSON.stringify(meta.title)},\n    subtitle: ${JSON.stringify(meta.subtitle)},\n    duration: ${JSON.stringify(meta.duration)},\n    category: ${JSON.stringify(meta.category)},\n    narrator: ${JSON.stringify(meta.narrator)},\n    tone: ${JSON.stringify(meta.tone)},\n    accent: ${JSON.stringify(meta.accent)},\n    cover: ${entry.cover.source},\n    audio: ${entry.audio.source}\n  }`;
    })
    .join(',\n')}\n];\n`;

  fs.writeFileSync(manifestPath, manifest);
  console.log(`Story manifest generated with ${entries.length} item(s).`);
}

buildManifest();

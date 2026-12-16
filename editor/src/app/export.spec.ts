import { createDemoProject, usedFiles } from '@hge/engine';
import { dataUrlFor, exportGame, type ExportSource } from './export';
import { setTitle } from './model/doc';

const demo = createDemoProject();
const wanted = usedFiles(demo);

function source(over: Partial<ExportSource> = {}): ExportSource & { asked: string[] } {
  const asked: string[] = [];
  return {
    asked,
    text: (path) => {
      asked.push(path);
      return Promise.resolve('window.__runtime = "ok";');
    },
    bytes: (path) => {
      asked.push(path);
      return Promise.resolve(new TextEncoder().encode(`bytes of ${path}`));
    },
    ...over,
  };
}

/** The entries of a ZIP written by zipStored (no data descriptors), read from the local headers. */
async function entries(blob: Blob): Promise<Map<string, Uint8Array>> {
  // jsdom's Blob has no arrayBuffer().
  const bytes = new Uint8Array(
    await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error ?? new Error('read failed'));
      reader.readAsArrayBuffer(blob);
    }),
  );
  const view = new DataView(bytes.buffer);
  const result = new Map<string, Uint8Array>();
  for (let pos = 0; view.getUint32(pos, true) === 0x04034b50;) {
    const size = view.getUint32(pos + 18, true);
    const nameLength = view.getUint16(pos + 26, true);
    const start = pos + 30 + nameLength;
    const name = new TextDecoder().decode(bytes.subarray(pos + 30, start));
    result.set(name, bytes.subarray(start, start + size));
    pos = start + size;
  }
  return result;
}

const html = async (blob: Blob): Promise<string> =>
  new TextDecoder().decode((await entries(blob)).get('index.html'));

describe('exportGame', () => {
  it('packs exactly one index.html, without module scripts or web addresses', async () => {
    const blob = await exportGame(demo, source());
    expect([...(await entries(blob)).keys()]).toEqual(['index.html']);
    const text = await html(blob);
    expect(text).not.toContain('type="module"');
    expect(text).not.toContain('http');
    expect(text).toContain('window.__runtime = "ok";');
  });

  it('loads the runtime and every used file relative to the page', async () => {
    const src = source();
    await exportGame(demo, src);
    expect(src.asked).toEqual(['runtime/runtime.iife.js', ...wanted.map((f) => `builtin/${f}`)]);
  });

  it('embeds the files as data URLs under their plain names', async () => {
    const doc = new DOMParser().parseFromString(
      await html(await exportGame(demo, source())),
      'text/html',
    );
    const files = JSON.parse(doc.getElementById('game-files')?.textContent ?? '{}') as Record<
      string,
      string
    >;
    expect(Object.keys(files)).toEqual(wanted);
    for (const [name, url] of Object.entries(files)) {
      const mime = name.endsWith('.ogg') ? 'audio/ogg' : 'image/png';
      expect(url.startsWith(`data:${mime};base64,`)).toBe(true);
      expect(atob(url.split(',')[1] ?? '')).toBe(`bytes of builtin/${name}`);
    }
  });

  it('keeps a title with </script>, quotes and umlauts intact after parsing', async () => {
    const title = 'Käfer </script><b>"&" Größe';
    const project = setTitle(demo, title);
    const doc = new DOMParser().parseFromString(
      await html(await exportGame(project, source())),
      'text/html',
    );
    expect(doc.title).toBe(title);
    expect(doc.querySelector('b')).toBeNull();
    const data = JSON.parse(doc.getElementById('game-data')?.textContent ?? '{}') as typeof project;
    expect(data.meta.title).toBe(title);
  });

  it('keeps an own image in the project only: not loaded, embedded once, kept after parsing', async () => {
    const dataUrl =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==';
    const own = {
      id: 'mine',
      kind: 'image' as const,
      name: 'Eigen',
      dataUrl,
      frameWidth: 1,
      frameHeight: 1,
      animations: {},
    };
    const unused = { ...own, id: 'unused', name: 'Weg', dataUrl: dataUrl.replace('AAAA', 'BBBB') };
    const [first, ...rest] = demo.levels;
    const used = {
      ...demo,
      assets: [...demo.assets, own, unused],
      levels: [
        {
          ...first!,
          objects: first!.objects.map((o, i) => (i === 0 ? { ...o, asset: 'mine' } : o)),
        },
        ...rest,
      ],
    };
    const src = source();
    const text = await html(await exportGame(used, src));
    // Pictures nobody uses stay out of the game.
    expect(text).not.toContain(unused.dataUrl);
    expect(src.asked.filter((p) => p.includes('mine') || p.includes('Eigen'))).toEqual([]);
    expect(text.split(dataUrl).length - 1).toBe(1);
    const doc = new DOMParser().parseFromString(text, 'text/html');
    const data = JSON.parse(doc.getElementById('game-data')?.textContent ?? '{}') as typeof demo;
    expect(data.assets.find((a) => a.id === 'mine')).toEqual(own);
    expect(data.assets.find((a) => a.id === 'unused')).toBeUndefined();
  });

  it('fails with a message and no ZIP when a file cannot be loaded', async () => {
    const failing = source({
      bytes: (path) => Promise.reject(new Error(`missing ${path}`)),
    });
    await expect(exportGame(demo, failing)).rejects.toThrow('missing builtin/');
  });

  it('fails when the runtime cannot be loaded', async () => {
    const failing = source({
      text: () => Promise.reject(new Error('no runtime')),
    });
    await expect(exportGame(demo, failing)).rejects.toThrow('no runtime');
  });
});

describe('dataUrlFor', () => {
  it('knows png and ogg', () => {
    expect(dataUrlFor('a/b.png', new Uint8Array([1, 2, 3]))).toBe('data:image/png;base64,AQID');
    expect(dataUrlFor('s.ogg', new Uint8Array([1]))).toBe('data:audio/ogg;base64,AQ==');
  });

  it('encodes large files', () => {
    const big = new Uint8Array(200_000).fill(65);
    expect(dataUrlFor('big.png', big).length).toBe('data:image/png;base64,'.length + 266_668);
  });

  it('refuses an unknown extension with the file name in the message', () => {
    expect(() => dataUrlFor('sheet.gif', new Uint8Array())).toThrow('sheet.gif');
  });
});

import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crc32, zipStored } from './zip';

const ascii = (s: string): Uint8Array => new TextEncoder().encode(s);

describe('crc32', () => {
  it('matches the standard check value', () => {
    expect(crc32(ascii('123456789'))).toBe(0xcbf43926);
  });
  it('is 0 for empty data', () => {
    expect(crc32(new Uint8Array())).toBe(0);
  });
});

/** Runs a system tool; a missing tool fails loudly instead of skipping. */
function run(cmd: string, args: string[]): Uint8Array {
  try {
    return execFileSync(cmd, args);
  } catch (error) {
    const e = error as { code?: string; stdout?: Uint8Array; stderr?: Uint8Array };
    if (e.code === 'ENOENT') {
      throw new Error(`The test needs the "${cmd}" command line tool, but it is not installed.`, {
        cause: error,
      });
    }
    const text = (b?: Uint8Array): string => new TextDecoder().decode(b);
    throw new Error(`${cmd} failed: ${text(e.stdout)}${text(e.stderr)}`, { cause: error });
  }
}

describe('zipStored', () => {
  it('writes a ZIP that unzip accepts and unpacks byte-identical', () => {
    const bytes = Uint8Array.from({ length: 300 }, (_, i) => (i * 7) % 256);
    const files = [
      { name: 'index.html', data: ascii('<p>Grüße</p>') },
      { name: 'Größe.bin', data: bytes },
      { name: 'leer.txt', data: new Uint8Array() },
    ];
    const dir = mkdtempSync(join(tmpdir(), 'hge-zip-'));
    try {
      const zip = join(dir, 'test.zip');
      writeFileSync(zip, zipStored(files, new Date(2026, 11, 8, 12, 30, 10)));
      expect(new TextDecoder().decode(run('unzip', ['-t', zip]))).toContain('No errors detected');
      for (const f of files) {
        // unzip mangles non-ASCII names without a UTF-8 locale, so match them with a wildcard.
        const pattern = f.name.replace(/[^\x20-\x7e]+/g, '*');
        expect(Array.from(run('unzip', ['-p', zip, pattern]))).toEqual(Array.from(f.data));
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('clamps the DOS year to 1980 to 2107', () => {
    const dosYear = (d: Date): number =>
      (new DataView(zipStored([{ name: 'a', data: new Uint8Array() }], d).buffer).getUint16(
        12,
        true,
      ) >>
        9) +
      1980;
    expect(dosYear(new Date(3000, 0, 1))).toBe(2107);
    expect(dosYear(new Date(1970, 0, 1))).toBe(1980);
  });

  it('sets the UTF-8 flag and stores without compression', () => {
    const zip = zipStored([{ name: 'ä.txt', data: ascii('x') }]);
    const view = new DataView(zip.buffer);
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    expect(view.getUint16(6, true) & 0x0800).toBe(0x0800);
    expect(view.getUint16(8, true)).toBe(0);
  });
});

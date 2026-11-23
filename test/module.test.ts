import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Kernel } from '@arklight/nimbi-kernel';
import { describe, expect, it } from 'vitest';
import { EmbedModule } from '../src/index.ts';

const kernel = (config: Record<string, unknown>) => new Kernel({ config, dataRoot: mkdtempSync(join(tmpdir(), 'mod-')) });
const warned = (k: Kernel, text: string) => k.logs.recent().some((r) => r.level === 'warn' && r.msg.includes(text));

describe('the embed module', () => {
  it('does not hold up startup; a model that cannot load fails embed() with the reason', async () => {
    const k = kernel({ embed: { model: 'no-such-model', device: 'cpu' } }).add(new EmbedModule());
    await k.start();
    const e = k.services.get('embed');
    expect(e.model).toBe('no-such-model');
    await expect(e.embed(['x'], 'query')).rejects.toThrow('unknown embedding model');
    await k.stop();
  });
});

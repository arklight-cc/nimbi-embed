import { describe, expect, it } from 'vitest';
import { EMBED_MODELS, Embedder } from '../src/index.ts';

/** A model whose vectors move with the batch size, as padding moved the quantized weights' vectors. */
function fake() {
  const seen: string[][] = [];
  const tokenizer = (texts: string[]) => {
    seen.push(texts);
    const seq = Math.max(...texts.map((t) => t.length));
    return { texts, seq, attention_mask: { tolist: () => texts.map((t) => Array.from({ length: seq }, (_, i) => (i < t.length ? 1 : 0))) } };
  };
  const model = async (inputs: { texts: string[]; seq: number }) => {
    const dim = 2;
    const { texts, seq } = inputs;
    const data = new Float32Array(texts.length * seq * dim);
    texts.forEach((t, b) => {
      for (let s = 0; s < seq; s++) {
        data[(b * seq + s) * dim] = t.length;
        data[(b * seq + s) * dim + 1] = texts.length; // the batch leaks into the vector
      }
    });
    return { last_hidden_state: { dims: [texts.length, seq, dim], data } };
  };
  const info = EMBED_MODELS['bge-m3']!;
  const e = Reflect.construct(Embedder as unknown as new (...a: unknown[]) => Embedder, [info, tokenizer, model, 'cpu', 'q8', 0, null]);
  return { e, seen };
}

describe('the embedder', () => {
  it('embeds one text at a time, so a text gets the same vector whatever it is embedded with', async () => {
    const { e, seen } = fake();
    const together = await e.embed(['ab', 'abcd', 'a'], 'doc');
    const alone = [(await e.embed(['ab'], 'doc'))[0]!, (await e.embed(['abcd'], 'doc'))[0]!, (await e.embed(['a'], 'doc'))[0]!];
    expect(together.map((v) => [...v])).toEqual(alone.map((v) => [...v]));
    expect(seen.every((t) => t.length === 1)).toBe(true);
  });
});

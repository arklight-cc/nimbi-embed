import { parseSection, type EmbedService, type ModuleContext, type NimbiModule } from '@arklight/nimbi-kernel';
import type { TextEmbedder } from './client.ts';
import { embedConfigSchema } from './config.ts';
import { loadEmbedder } from './setup.ts';

/**
 * Provides the `embed` service. The model loads in the background (the first time it also measures
 * GPU against CPU, which takes a minute or two), so startup does not wait; embed() waits for it.
 * When `tts` is present, the measurement includes the delay to speech synthesis.
 */
export class EmbedModule implements NimbiModule {
  readonly id = 'embed';
  readonly configSection = 'embed';
  readonly provides = ['embed'];
  readonly needs = [];
  readonly wants = ['tts'];
  private loading: Promise<TextEmbedder> | null = null;

  async start(ctx: ModuleContext): Promise<void> {
    const cfg = parseSection(embedConfigSchema, ctx.config, 'embed');
    const log = ctx.log;
    const tts = ctx.services.has('tts') ? ctx.services.get('tts') : undefined;
    const loading = loadEmbedder(cfg, { tts, log: (m) => log.info(m) });
    this.loading = loading;
    let loaded: TextEmbedder | null = null;
    loading.then(
      (e) => {
        loaded = e;
        log.info(`embeddings ready: ${e.info.name} on ${e.device} (${Math.round(e.loadMs)} ms)`);
      },
      (e: unknown) => log.warn(`embeddings are off: ${e instanceof Error ? e.message : String(e)}`),
    );
    const service: EmbedService = {
      // with the weights once loaded (q8 on CPU, fp16 on GPU give slightly different vectors)
      get model() {
        // /single: made one text at a time (2026-11-24); vectors made in batches before are of another kind, made again
        return loaded ? `${loaded.info.name}@${loaded.dtype}/single` : cfg.model;
      },
      embed: async (texts, kind) => (await loading).embed(texts, kind),
    };
    ctx.services.provide('embed', service);
  }

  async stop(): Promise<void> {
    const loading = this.loading;
    this.loading = null;
    // not waited for: the first load downloads the model and measures for minutes; stopping (switching characters,
    // a module that failed) must not wait for it. Let go of it once it is there
    void loading?.then((e) => e.dispose(), () => {});
  }
}

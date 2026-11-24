import type { ModuleCatalog } from '@arklight/nimbi-kernel';
import { EmbedModule } from './module.ts';

export * from './config.ts';
export * from './client.ts';
export * from './embedder.ts';
export * from './models.ts';
export * from './setup.ts';
export * from './module.ts';

/** The modules this package offers to `nimbi run` (the kernel's [kernel] packages). */
export const nimbiModules: ModuleCatalog = {
  'embed': () => new EmbedModule(),
};

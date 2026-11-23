/**
 * Measures again whether the embedding model runs on the GPU or the CPU, and saves the choice.
 *   pnpm embed:setup
 * Normally this is measured automatically on first load; use this after changing the GPU and similar.
 * This measures search time only. A distribution that also runs speech synthesis passes it to
 * chooseDevice (opts.tts) so the delay to synthesis is compared too.
 */
import { existsSync } from 'node:fs';
import { loadConfigFiles, parseSection } from '@arklight/nimbi-kernel';
import { embedConfigSchema } from './config.ts';
import { chooseDevice } from './setup.ts';

if (existsSync('.env')) process.loadEnvFile('.env');
const s = parseSection(embedConfigSchema, loadConfigFiles().embed, 'embed');
console.log(`model: ${s.model} (${s.threads} cores on the CPU)`);
if (s.device !== 'auto') console.log(`note: the config says device = "${s.device}", so the measurement is not used (set "auto" to use it)`);
await chooseDevice(s.model, { threads: s.threads, choicePath: s.choicePath, log: console.log });

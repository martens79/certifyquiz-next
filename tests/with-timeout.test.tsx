import assert from 'node:assert/strict';
import test from 'node:test';
import { withTimeout } from '../src/lib/with-timeout';

test('withTimeout: restituisce il valore e non annulla la richiesta', async () => {
  let seen: AbortSignal | undefined;
  assert.equal(await withTimeout(async (signal) => { seen = signal; return 7; }, 50), 7);
  await new Promise((resolve) => setTimeout(resolve, 80));
  assert.equal(seen?.aborted, false);
});

test('withTimeout: richiesta appesa => errore e signal annullato', async () => {
  let seen: AbortSignal | undefined;
  await assert.rejects(withTimeout((signal) => { seen = signal; return new Promise(() => {}); }, 20), /REQUEST_TIMEOUT/);
  assert.equal(seen?.aborted, true);
});

test('withTimeout: propaga l’errore originale', async () => {
  await assert.rejects(withTimeout(async () => { throw new Error('rete'); }, 50), /rete/);
});

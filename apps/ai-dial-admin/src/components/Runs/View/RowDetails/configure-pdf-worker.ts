/*
 * `pdfjs-dist`'s worker setup is owned by the app, not by
 * `@epam/ai-dial-attachment-canvas` — a lib must not mutate a third-party
 * runtime's global state (`GlobalWorkerOptions` is shared by every
 * `pdfjs-dist` consumer in the app), and the app is the right place to
 * decide which worker build/version every consumer should share. Both
 * imports are dynamic so `pdfjs-dist` stays out of the eager bundle — it is
 * only fetched the first time a PDF attachment is actually opened.
 *
 * Same pattern as ai-dial-chat's `configurePdfWorker`, with webpack
 * `asset/resource` (see next.config.js) instead of Vite's `?url` import.
 */
let configurePdfWorkerPromise: Promise<void> | null = null;

/** Points `pdfjs-dist`'s worker at the app's own bundled worker script. Idempotent — safe to call on every PDF open. */
export const configurePdfWorker = (): Promise<void> => {
  if (!configurePdfWorkerPromise) {
    configurePdfWorkerPromise = (async () => {
      try {
        const { GlobalWorkerOptions } = await import('pdfjs-dist');
        // Webpack `asset/resource` turns this into a URL string; the .mjs file has no types.
        // @ts-expect-error -- worker entry has no declarations; next.config emits it as an asset URL
        const workerModule = await import('pdfjs-dist/build/pdf.worker.min.mjs');
        const pdfWorkerUrl =
          typeof workerModule === 'string' ? workerModule : (workerModule as { default: string }).default;
        GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
      } catch (error) {
        configurePdfWorkerPromise = null;
        throw error;
      }
    })();
  }
  return configurePdfWorkerPromise;
};

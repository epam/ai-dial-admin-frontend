/** Core's own reason for refusing a request, when its failure body carries a non-blank string `display_message`. */
export const getCoreFailureMessage = (body: unknown): string | undefined => {
  if (body == null || typeof body !== 'object') {
    return void 0;
  }
  const message = (body as { display_message?: unknown }).display_message;

  return typeof message === 'string' && message.trim() !== '' ? message : void 0;
};

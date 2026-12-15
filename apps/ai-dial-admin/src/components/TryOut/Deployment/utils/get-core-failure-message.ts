/** Core's own reason for refusing a request, when its failure body carries a non-blank string `display_message`. */
export const getCoreFailureMessage = (body: unknown): string | undefined => {
  if (body == null || typeof body !== 'object') {
    return void 0;
  }
  const error = (body as { error?: unknown }).error;
  const nestedMessage =
    error != null && typeof error === 'object' ? (error as { display_message?: unknown }).display_message : undefined;

  if (typeof nestedMessage === 'string' && nestedMessage.trim() !== '') {
    return nestedMessage;
  }

  const message = (body as { display_message?: unknown }).display_message;

  return typeof message === 'string' && message.trim() !== '' ? message : void 0;
};

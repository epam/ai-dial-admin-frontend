import { SdkMultipartBody } from './models';

/**
 * The one cast between a multipart `FormData` and the SDK's upload body type. Every upload operation declares its
 * body as `{ file: string }` (a binary field), but `openapi-fetch` hands a `FormData` body to the `Request` untouched,
 * so the platform sets `multipart/form-data` with its boundary. Remove once the SDK types the body as `FormData`.
 */
export const asSdkMultipartBody = (form: FormData): SdkMultipartBody => form as unknown as SdkMultipartBody;

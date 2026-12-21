import { Token } from '@/src/models/auth';
import { ServerActionResponse } from '@/src/models/server-action';
import { CoreApi } from './core-api';

/**
 * Reads that resolve against DIAL Core's merged configuration rather than a bucket, so both schema
 * populations answer through one route. `AssetApi` cannot serve either: it lists a bucket, which
 * holds only the API-written half. Lookup is by the schema's own `$id`, as `AppRunnerSchemaApi` does.
 */
export class CatalogSchemasApi extends CoreApi {
  listSchemas(token: Token): Promise<ServerActionResponse> {
    return this.sdkAction(token, (init) => this.sdk.listCatalogSchemas(init));
  }

  schema(token: Token, id: string): Promise<ServerActionResponse> {
    return this.sdkAction(token, (init) => this.sdk.getCatalogSchema({ ...init, params: { query: { id } } }));
  }
}

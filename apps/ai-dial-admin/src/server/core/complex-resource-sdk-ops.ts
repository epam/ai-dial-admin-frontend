import { ResourceType } from '@/src/types/resource-type';
import { splitBucketPath } from './asset-sdk-ops';
import { ComplexResourceSdkOps } from './models';

/**
 * The SDK operations of one complex-resource group, chosen once per group instead of branching in every method. Each
 * closure receives paths already encoded with `encodeCorePath` and sends them as given; the first segment of `path`
 * is the bucket. A path that is only a bucket gives an empty SDK path, so the request ends in `/{bucket}/`.
 *
 * The files listing passes an empty file path: the SDK has no listing operation without one, so the request is
 * `.../files/?recursive=true`, where the hand-written client sent `.../files?recursive=true`.
 *
 * Conditional headers (`If-Match`, `If-None-Match: *`) travel in `init.headers`, never in `params.header`: the bundle
 * upload declares only `If-Match`, so a create's `If-None-Match` would not type-check there.
 */
export const SKILL_SDK_OPS: ComplexResourceSdkOps = {
  listMetadata: (sdk, path, query, init) => {
    const { bucket, path: rest } = splitBucketPath(path, ResourceType.SKILL);
    return sdk.listSkillMetadata(bucket, rest, { ...init, params: { query } });
  },
  listFileMetadata: (sdk, path, init) => {
    const { bucket, path: rest } = splitBucketPath(path, ResourceType.SKILL);
    return sdk.listSkillFileMetadata(bucket, rest, '', { ...init, params: { query: { recursive: true } } });
  },
  uploadFile: (sdk, path, filePath, body, init) => {
    const { bucket, path: rest } = splitBucketPath(path, ResourceType.SKILL);
    return sdk.uploadSkillFile(bucket, rest, filePath, { ...init, body });
  },
  uploadFolder: (sdk, path, body, init) => {
    const { bucket, path: rest } = splitBucketPath(path, ResourceType.SKILL);
    return sdk.uploadSkillFolder(bucket, rest, { ...init, body });
  },
  createGroupingFolder: (sdk, path, init) => {
    const { bucket, path: rest } = splitBucketPath(path, ResourceType.SKILL);
    return sdk.createSkillGroupingFolder(bucket, rest, init);
  },
  downloadFile: (sdk, path, filePath, init) => {
    const { bucket, path: rest } = splitBucketPath(path, ResourceType.SKILL);
    return sdk.downloadSkillFile(bucket, rest, filePath, init);
  },
  deleteFile: (sdk, path, filePath, init) => {
    const { bucket, path: rest } = splitBucketPath(path, ResourceType.SKILL);
    return sdk.deleteSkillFile(bucket, rest, filePath, init);
  },
  deleteFolder: (sdk, path, init) => {
    const { bucket, path: rest } = splitBucketPath(path, ResourceType.SKILL);
    return sdk.deleteSkillFolder(bucket, rest, init);
  },
  deleteGroupingFolder: (sdk, path, init) => {
    const { bucket, path: rest } = splitBucketPath(path, ResourceType.SKILL);
    return sdk.deleteSkillGroupingFolder(bucket, rest, init);
  },
};

export const PROJECT_SDK_OPS: ComplexResourceSdkOps = {
  listMetadata: (sdk, path, query, init) => {
    const { bucket, path: rest } = splitBucketPath(path, ResourceType.PROJECT);
    return sdk.listProjectMetadata(bucket, rest, { ...init, params: { query } });
  },
  listFileMetadata: (sdk, path, init) => {
    const { bucket, path: rest } = splitBucketPath(path, ResourceType.PROJECT);
    return sdk.listProjectFileMetadata(bucket, rest, '', { ...init, params: { query: { recursive: true } } });
  },
  uploadFile: (sdk, path, filePath, body, init) => {
    const { bucket, path: rest } = splitBucketPath(path, ResourceType.PROJECT);
    return sdk.uploadProjectFile(bucket, rest, filePath, { ...init, body });
  },
  uploadFolder: (sdk, path, body, init) => {
    const { bucket, path: rest } = splitBucketPath(path, ResourceType.PROJECT);
    return sdk.uploadProjectFolder(bucket, rest, { ...init, body });
  },
  createGroupingFolder: (sdk, path, init) => {
    const { bucket, path: rest } = splitBucketPath(path, ResourceType.PROJECT);
    return sdk.createProjectGroupingFolder(bucket, rest, init);
  },
  downloadFile: (sdk, path, filePath, init) => {
    const { bucket, path: rest } = splitBucketPath(path, ResourceType.PROJECT);
    return sdk.downloadProjectFile(bucket, rest, filePath, init);
  },
  deleteFile: (sdk, path, filePath, init) => {
    const { bucket, path: rest } = splitBucketPath(path, ResourceType.PROJECT);
    return sdk.deleteProjectFile(bucket, rest, filePath, init);
  },
  deleteFolder: (sdk, path, init) => {
    const { bucket, path: rest } = splitBucketPath(path, ResourceType.PROJECT);
    return sdk.deleteProjectFolder(bucket, rest, init);
  },
  deleteGroupingFolder: (sdk, path, init) => {
    const { bucket, path: rest } = splitBucketPath(path, ResourceType.PROJECT);
    return sdk.deleteProjectGroupingFolder(bucket, rest, init);
  },
};

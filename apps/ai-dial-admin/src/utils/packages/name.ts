import { PACKAGE_NAME_FORBIDDEN_CHARACTERS } from '@/src/components/Assets/Platform/InferencePackages/constants';

/** Core's rule for a package name: one segment, so no `/`, and no `@` (a reference mark) or `%`. */
export const isPackageNameValid = (name: string): boolean =>
  name.trim() !== '' && !PACKAGE_NAME_FORBIDDEN_CHARACTERS.some((character) => name.includes(character));

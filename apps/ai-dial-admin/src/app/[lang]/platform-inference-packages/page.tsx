import PlatformInferencePackagesList from '@/src/components/Assets/Platform/InferencePackages/List';
import { SaveValidationContextProvider } from '@/src/context/SaveValidationContext';

export const dynamic = 'force-dynamic';

export default async function Page() {
  return (
    <SaveValidationContextProvider>
      <PlatformInferencePackagesList />
    </SaveValidationContextProvider>
  );
}

import PlatformPolicyAssignmentsList from '@/src/components/Assets/Platform/PolicyAssignments/List';
import { SaveValidationContextProvider } from '@/src/context/SaveValidationContext';

export const dynamic = 'force-dynamic';

export default async function Page() {
  return (
    <SaveValidationContextProvider>
      <PlatformPolicyAssignmentsList />
    </SaveValidationContextProvider>
  );
}

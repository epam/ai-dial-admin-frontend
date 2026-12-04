import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { createPackage } from '@/src/app/[lang]/platform-inference-packages/actions';
import CreatePackageModal from '@/src/components/Assets/Platform/InferencePackages/CreatePackageModal';
import { ButtonsI18nKey, InferencePackagesI18nKey } from '@/src/constants/i18n';
import { SaveValidationContextProvider } from '@/src/context/SaveValidationContext';
import { navigationMock } from '@/test-mocks/navigation';
import { notificationMock } from '@/test-mocks/notification';

vi.unmock('@/src/context/SaveValidationContext');

vi.mock('@/src/app/[lang]/platform-inference-packages/actions');
vi.mock('@/src/components/Assets/Platform/InferencePackages/use-deployment-rows', () => ({
  useDeploymentRows: () => ({ rows: [], isLoading: false }),
}));
vi.mock('@/src/components/Assets/Platform/InferencePackages/DeploymentRowsPicker', () => ({
  default: ({ selected, onChange }: { selected: string[]; onChange: (ids: string[]) => void }) => (
    <button type="button" onClick={() => onChange([...selected, 'aliases/public/strong'])}>
      pick-strong
    </button>
  ),
}));

const nameInput = () => screen.getByRole('textbox', { name: /entityfields.name/i });
const descriptionInput = () => screen.getByRole('textbox', { name: /entityfields.description/i });
const nextButton = () => screen.getByRole('button', { name: ButtonsI18nKey.Next });
const createButton = () => screen.getByRole('button', { name: ButtonsI18nKey.Create });

const renderModal = (names: string[] = []) => {
  const onClose = vi.fn();
  render(
    <SaveValidationContextProvider>
      <CreatePackageModal isOpen names={names} onClose={onClose} />
    </SaveValidationContextProvider>,
  );
  return { onClose };
};

describe('CreatePackageModal', () => {
  beforeEach(() => {
    vi.mocked(createPackage).mockResolvedValue({ success: true });
  });

  test('starts on the Properties step with Next unavailable', () => {
    renderModal();

    expect(nameInput()).toHaveValue('');
    expect(nextButton()).toBeDisabled();
  });

  test('enables Next once the name is valid', () => {
    renderModal();

    fireEvent.change(nameInput(), { target: { value: 'engineering' } });

    expect(nextButton()).toBeEnabled();
  });

  test.each(['team/a', '@eng', 'a%b'])('does not allow the name %s, which Core refuses', (name) => {
    renderModal();

    fireEvent.change(nameInput(), { target: { value: name } });

    expect(nextButton()).toBeDisabled();
  });

  test('explains why a name with @ is refused, which the shared name check lets through', () => {
    renderModal();

    fireEvent.change(nameInput(), { target: { value: '@eng' } });

    expect(screen.getByText(InferencePackagesI18nKey.NameInvalid)).toBeTruthy();
  });

  test('rejects a name that already exists', () => {
    renderModal(['engineering']);

    fireEvent.change(nameInput(), { target: { value: 'engineering' } });

    expect(nextButton()).toBeDisabled();
  });

  test('keeps the entered values when going back from the Deployments step', async () => {
    const user = userEvent.setup();
    renderModal();
    fireEvent.change(nameInput(), { target: { value: 'engineering' } });
    fireEvent.change(descriptionInput(), { target: { value: 'Eng plan' } });

    await user.click(nextButton());
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Back }));

    expect(nameInput()).toHaveValue('engineering');
    expect(descriptionInput()).toHaveValue('Eng plan');
  });

  test('keeps Create unavailable until a deployment is selected', async () => {
    const user = userEvent.setup();
    renderModal();
    fireEvent.change(nameInput(), { target: { value: 'engineering' } });
    await user.click(nextButton());

    expect(createButton()).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'pick-strong' }));

    expect(createButton()).toBeEnabled();
  });

  test('creates the package with the stored ids, notifies, opens it and closes', async () => {
    const user = userEvent.setup();
    const { onClose } = renderModal();
    fireEvent.change(nameInput(), { target: { value: 'engineering' } });
    fireEvent.change(descriptionInput(), { target: { value: 'Eng plan' } });
    await user.click(nextButton());
    await user.click(screen.getByRole('button', { name: 'pick-strong' }));

    await user.click(createButton());

    await vi.waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(createPackage).toHaveBeenCalledWith({
      name: 'engineering',
      deployments: ['aliases/public/strong'],
      description: 'Eng plan',
    });
    expect(notificationMock.showNotification).toHaveBeenCalledOnce();
    expect(navigationMock.router.push).toHaveBeenCalledOnce();
  });

  test('shows one error notification and keeps the form open when creation fails', async () => {
    vi.mocked(createPackage).mockResolvedValue({ success: false, errorHeader: 'Failed' });
    const user = userEvent.setup();
    const { onClose } = renderModal();
    fireEvent.change(nameInput(), { target: { value: 'engineering' } });
    await user.click(nextButton());
    await user.click(screen.getByRole('button', { name: 'pick-strong' }));

    await user.click(createButton());

    await vi.waitFor(() => expect(notificationMock.showNotification).toHaveBeenCalledOnce());
    expect(onClose).not.toHaveBeenCalled();
    expect(navigationMock.router.push).not.toHaveBeenCalled();
    expect(createButton()).toBeEnabled();
  });
});

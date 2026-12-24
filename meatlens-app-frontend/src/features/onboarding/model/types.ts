export interface OnboardingSecondaryAction {
  label: string;
  onClick: () => void;
}

export interface OnboardingPageViewModel {
  errorMessage: string | null;
  isBusy: boolean;
  onFinish: () => void;
  secondaryAction: OnboardingSecondaryAction;
}

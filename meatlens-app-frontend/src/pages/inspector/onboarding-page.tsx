import { OnboardingPageView, useOnboarding } from "@/features/onboarding";
import { renderRealTutorialScene } from "@/widgets/tutorial-scenes";

const OnboardingPage = () => {
  const onboardingPage = useOnboarding();

  return (
    <OnboardingPageView
      {...onboardingPage}
      renderScene={renderRealTutorialScene}
    />
  );
};

export default OnboardingPage;

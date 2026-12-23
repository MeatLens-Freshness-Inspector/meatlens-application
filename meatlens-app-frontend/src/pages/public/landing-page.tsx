import { useAuth } from "@/entities/user";
import {
  BottomCtaSection,
  FeaturesSection,
  HeroSection,
  LandingFooter,
  LandingHeader,
  LogTicker,
  WorkflowSection,
} from "@/widgets/public-landing";
import { useLandingStats } from "@/features/public-landing";

const LandingPage = () => {
  const { user } = useAuth();
  const { statCards } = useLandingStats();
  const isSignedIn = Boolean(user);

  return (
    <div className="landing-page min-h-screen overflow-x-hidden selection:bg-[#218c5a]/15 selection:text-[#111312]">
      <LandingHeader isSignedIn={isSignedIn} />

      <main>
        <HeroSection isSignedIn={isSignedIn} statCards={statCards} />
        <LogTicker />
        <WorkflowSection />
        <FeaturesSection />
        <BottomCtaSection isSignedIn={isSignedIn} />
      </main>

      <LandingFooter isSignedIn={isSignedIn} />
    </div>
  );
};

export default LandingPage;

import { HeroSection } from '../components/landing/HeroSection';
import { FeatureGrid } from '../components/landing/FeatureGrid';
import { Manifesto } from '../components/landing/Manifesto';
import { AiCoachShowcase } from '../components/landing/AiCoachShowcase';
import { VisualizationShowcase } from '../components/landing/VisualizationShowcase';
import { FriendsShowcase } from '../components/landing/FriendsShowcase';
import { ContestShowcase } from '../components/landing/ContestShowcase';
import { CtaSection } from '../components/landing/CtaSection';
import { useSmoothScroll } from '../hooks/useSmoothScroll';

export function HomePage() {
  useSmoothScroll();

  return (
    <main className="overflow-x-clip">
      <HeroSection />
      <FeatureGrid />
      <Manifesto />
      <AiCoachShowcase />
      <VisualizationShowcase />
      <FriendsShowcase />
      <ContestShowcase />
      <CtaSection />
    </main>
  );
}

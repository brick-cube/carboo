import { Hero } from "@/components/home/Hero";
import { RoutesSection } from "@/components/home/RoutesSection";
import { HowItWorks } from "@/components/home/HowItWorks";
import { HomeCTA } from "@/components/home/HomeCTA";

export default function Home() {
    return (
        <main className="home-page">
            <Hero />
            <div className="max-w-7xl mx-auto">
                <RoutesSection />
                <HowItWorks />
                <HomeCTA />
            </div>
        </main>
    );
}

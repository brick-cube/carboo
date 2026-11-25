import { Hero } from "@/components/home/Hero";
import { RoutesSection } from "@/components/home/RoutesSection";
import { HowItWorks } from "@/components/home/HowItWorks";
import { HomeCTA } from "@/components/home/HomeCTA";

export default function Home() {
    return (
        <main className="home-page">
            <Hero />
            <div className="mx-auto max-w-7xl">
                <RoutesSection />
                <HowItWorks />
                <HomeCTA />
            </div>
        </main>
    );
}

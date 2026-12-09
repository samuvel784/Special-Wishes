import { useEffect } from "react";
import PageLayout from "@/components/PageLayout";
import { AboutDeveloper } from "@/components/AboutDeveloper";
import { applyPageMeta } from "@/lib/pageMeta";

const About = () => {
  useEffect(() => {
    applyPageMeta({
      title: "About",
      description: "Learn about Special Wishes, the digital greeting platform, and the developer behind it.",
      url: `${window.location.origin}/about`,
    });
  }, []);

  return (
    <PageLayout withAds>
      {/* About Developer */}
      <section className="relative px-3 sm:px-4 pb-24 sm:pb-28">
        <AboutDeveloper />
      </section>
    </PageLayout>
  );
};

export default About;

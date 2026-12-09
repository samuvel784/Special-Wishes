import { useEffect } from "react";
import PageLayout from "@/components/PageLayout";
import { PrivacySection } from "@/components/PrivacySection";
import { applyPageMeta } from "@/lib/pageMeta";

const Privacy = () => {
  useEffect(() => {
    applyPageMeta({
      title: "Privacy Policy",
      description: "How Special Wishes collects, uses and protects your data, and the services we rely on.",
      url: `${window.location.origin}/privacy`,
    });
  }, []);

  return (
    <PageLayout withAds>
      <section className="relative px-3 sm:px-4 pb-24 sm:pb-28">
        <PrivacySection />
      </section>
    </PageLayout>
  );
};

export default Privacy;

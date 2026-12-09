import { useEffect } from "react";
import PageLayout from "@/components/PageLayout";
import { InformationSection } from "@/components/InformationSection";
import { applyPageMeta } from "@/lib/pageMeta";

const Information = () => {
  useEffect(() => {
    applyPageMeta({
      title: "Information & Policies",
      description: "Platform information, refund policy, cookies and copyright policy for Special Wishes.",
      url: `${window.location.origin}/information`,
    });
  }, []);

  return (
    <PageLayout withAds>
      <section className="relative px-3 sm:px-4 pb-24 sm:pb-28">
        <InformationSection />
      </section>
    </PageLayout>
  );
};

export default Information;

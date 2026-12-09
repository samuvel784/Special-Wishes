import { useEffect } from "react";
import PageLayout from "@/components/PageLayout";
import { TermsSection } from "@/components/TermsSection";
import { applyPageMeta } from "@/lib/pageMeta";

const Terms = () => {
  useEffect(() => {
    applyPageMeta({
      title: "Terms & Conditions",
      description: "The terms that apply when you use Special Wishes, including accounts, payments and content.",
      url: `${window.location.origin}/terms`,
    });
  }, []);

  return (
    <PageLayout withAds>
      <section className="relative px-3 sm:px-4 pb-24 sm:pb-28">
        <TermsSection />
      </section>
    </PageLayout>
  );
};

export default Terms;

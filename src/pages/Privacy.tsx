import PageLayout from "@/components/PageLayout";
import { PrivacySection } from "@/components/PrivacySection";

const Privacy = () => {
  return (
    <PageLayout>
      <section className="relative px-3 sm:px-4 pb-24 sm:pb-28">
        <PrivacySection />
      </section>
    </PageLayout>
  );
};

export default Privacy;

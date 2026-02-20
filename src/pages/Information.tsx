import PageLayout from "@/components/PageLayout";
import { InformationSection } from "@/components/InformationSection";

const Information = () => {
  return (
    <PageLayout>
      <section className="relative px-3 sm:px-4 pb-24 sm:pb-28">
        <InformationSection />
      </section>
    </PageLayout>
  );
};

export default Information;

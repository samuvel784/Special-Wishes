import PageLayout from "@/components/PageLayout";
import { ContactSection } from "@/components/ContactSection";

const Contact = () => {
  return (
    <PageLayout>
      <section className="relative px-3 sm:px-4 pb-24 sm:pb-28">
        <ContactSection />
      </section>
    </PageLayout>
  );
};

export default Contact;

import { useEffect } from "react";
import PageLayout from "@/components/PageLayout";
import { ContactSection } from "@/components/ContactSection";
import { applyPageMeta } from "@/lib/pageMeta";

const Contact = () => {
  useEffect(() => {
    applyPageMeta({
      title: "Contact",
      description: "Get in touch with the Special Wishes team about greetings, payments or your account.",
      url: `${window.location.origin}/contact`,
    });
  }, []);

  return (
    <PageLayout withAds>
      <section className="relative px-3 sm:px-4 pb-24 sm:pb-28">
        <ContactSection />
      </section>
    </PageLayout>
  );
};

export default Contact;

import PageLayout from "@/components/PageLayout";
import { AboutDeveloper } from "@/components/AboutDeveloper";



const About = () => {
  return (
    <PageLayout>
    
      {/* About Developer */}
      <section className="relative px-3 sm:px-4 pb-24 sm:pb-28">
        <AboutDeveloper />
      </section>
    </PageLayout>
  );
};

export default About;

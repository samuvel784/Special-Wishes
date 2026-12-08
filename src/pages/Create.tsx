import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import CreateGreetingForm from "@/components/CreateGreetingForm";
import { applyPageMeta } from "@/lib/pageMeta";
import { occasions } from "@/types/greeting";

/**
 * Direct entry point for the builder (/create). The homepage keeps its inline flow; this route
 * exists so shared links, bookmarks and CTAs never land on a 404.
 *
 * `?occasion=<id>` pre-selects an occasion (used by "Create one like this" from the Ready-to-Share
 * library). Unknown ids are ignored rather than trusted.
 */
const Create = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requested = searchParams.get("occasion");
  const occasion = requested ? occasions.find((o) => o.id === requested) : undefined;

  useEffect(() => {
    applyPageMeta({
      title: "Create a Greeting",
      description: "Build a personalised animated greeting with photos, music and a secret message.",
    });
  }, []);

  return <CreateGreetingForm onBack={() => navigate("/")} occasion={occasion} />;
};

export default Create;

import { createFileRoute } from "@tanstack/react-router";
import { App } from "@/App";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "IronPulse Fitness Gym — AI Assistant" },
      { name: "description", content: "Ask the IronPulse AI assistant about timings, packages, memberships, free trials and technique." },
      { property: "og:title", content: "IronPulse Fitness Gym — AI Assistant" },
      { property: "og:description", content: "Ask the IronPulse AI assistant about timings, packages, memberships, free trials and technique." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: App,
});

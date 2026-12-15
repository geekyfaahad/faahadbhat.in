"use client";

import { useEffect } from "react";

const sections = ["work", "about", "writing", "questions", "brief"];

function sectionTool() {
  return {
    name: "navigateToSection",
    description: "Scroll to a section of Faahad Bhat’s portfolio.",
    inputSchema: {
      type: "object",
      properties: { section: { type: "string", enum: sections } },
      required: ["section"],
    },
    async execute({ section }: { section: string }) {
      const target = sections.includes(section) && document.getElementById(section);
      if (!target) throw new Error("Unknown portfolio section");
      target.scrollIntoView();
      return { content: [{ type: "text", text: target.textContent || section }] };
    },
  };
}

type ToolHost = {
  modelContext?: {
    registerTool(tool: ReturnType<typeof sectionTool>, options: { signal: AbortSignal }): void | Promise<void>;
    unregisterTool?(name: string): void;
  };
};

export function SectionTool() {
  useEffect(() => {
    const host = (document as Document & ToolHost).modelContext ?? (navigator as Navigator & ToolHost).modelContext;
    if (!host?.registerTool) return;
    const controller = new AbortController();
    const tool = sectionTool();
    async function register() {
      await host?.registerTool(tool, { signal: controller.signal });
    }
    register().catch(error => {
      if (!controller.signal.aborted) console.warn("Portfolio navigation tool unavailable", error);
    });
    return () => {
      if (host.unregisterTool) host.unregisterTool(tool.name);
      else controller.abort();
    };
  }, []);
  return null;
}

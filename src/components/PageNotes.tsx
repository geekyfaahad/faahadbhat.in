import type { ReactNode } from "react";

export function PageNotes({ sections }: { sections: readonly (readonly [string, ReactNode])[] }) {
  return <div className="page-notes">
    {sections.map(([title, body]) => <section className="resume-row" key={title}>
      <h2>{title}</h2>
      <div>{body}</div>
    </section>)}
  </div>;
}

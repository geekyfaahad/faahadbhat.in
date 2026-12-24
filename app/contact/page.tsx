import { Site, Socials, Intro } from "../../src/components/Site";
import { ContactForm } from "../../src/components/ContactForm";
import Link from "next/link";
import { PageNotes } from "../../src/components/PageNotes";

export const metadata = {
  title: "Contact",
  description: "Contact Faahad Bhat about a web project, a Python API, a software role or a question about a portfolio project. Send a message or email directly.",
  alternates: { canonical: "/contact" },
};
export default function Contact() {
  return <Site><section className="contact">
    <div><Intro title="Let’s talk">Have a project in mind or a question about my work? Send a message here or email me directly.</Intro>
      <a className="text-link" href="mailto:geekyfaahad@gmail.com">geekyfaahad@gmail.com</a>
      <Socials/>
    </div>
    <ContactForm/>
  </section>
    <PageNotes sections={[
      ["Planning a project", <>
        <p>Tell me who will use the software and what takes up most of their time today. One example of a real task is enough to start. If there is a deadline, an existing app or a system the new work has to connect to, include that too.</p>
        <p>For example, a travel team might write, “Three agents use one spreadsheet. When a guest changes dates, we have to update the itinerary and the follow-up list by hand. Can we make that a single edit?”</p>
      </>],
      ["Hiring or collaborating", <p>Share the role, the team’s location or time zone and the part of the product you need help with. You can review my <Link href="/about">experience and CV</Link> or browse <Link href="/work">my project work</Link> first. If one of those projects is close to what you have in mind, mention it so we have a starting point.</p>],
      ["Questions about a tool", <p>Include the name and version from the <Link href="/tools">tools page</Link>, your operating system and the step where you got stuck. A short error message is helpful. Leave out passwords, access keys and personal records. If you need to show a screenshot, remove private details and use the email link above. The form accepts text up to 4,000 characters.</p>],
    ]}/>
  </Site>;
}

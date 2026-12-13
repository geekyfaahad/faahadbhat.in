import { Site, Socials, Intro } from "../../src/components/Site";
import { ContactForm } from "../../src/components/ContactForm";
export const metadata = {title:"Contact"};
export default function Contact() {
  return <Site><section className="contact">
    <div><Intro title="Let’s talk">Have a project in mind or a question about my work? Send a message here or email me directly.</Intro>
      <a className="text-link" href="mailto:geekyfaahad@gmail.com">geekyfaahad@gmail.com</a>
      <Socials/>
    </div>
    <ContactForm/>
  </section></Site>;
}

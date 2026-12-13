import Link from "next/link";
import { Site, Intro } from "../src/components/Site";
// Next emits its own noindex tag for missing routes.
export const metadata = { robots: null };
export default function NotFound() {
  return <Site><Intro title="Page not found">The link may have changed or the page is no longer public.</Intro>
    <Link href="/" className="pill">Back home</Link></Site>;
}

import { AdminShell, adminMetadata } from "../../src/components/AdminShell";
import { PagesAdmin } from "../../src/components/Manage";
export const metadata = adminMetadata;
export default function Page() { return <AdminShell section="Pages"><PagesAdmin/></AdminShell>; }

import { notFound } from "next/navigation";
import Lab from "./Lab";

// TEMPORARY, preview only: pictures of the Human Design page with made-up
// people. Never exists on the live site, and this folder comes out before merge.
export const metadata = { robots: { index: false, follow: false } };

export default function Page() {
  if (process.env.MAPPED_DEPLOY_CONTEXT !== "deploy-preview" && process.env.NODE_ENV === "production") notFound();
  return <Lab />;
}

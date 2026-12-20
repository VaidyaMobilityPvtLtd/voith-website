import { draftMode } from "next/headers";
import { redirect } from "next/navigation";

/** Leaves preview (draft) mode and returns to the home page. */
export async function GET() {
  (await draftMode()).disable();
  redirect("/");
}

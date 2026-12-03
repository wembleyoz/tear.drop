// GET /manifest.txt: the Teardrop manifest.

import { manifest } from "@/lib/deck";
import { text } from "@/lib/text";

export async function GET() {
  return text(manifest);
}

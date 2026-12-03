// GET /llms.txt: how an AI assistant can hold a Teardrop conversation, with this site's addresses.

import { llmsTemplate } from "@/lib/deck";
import { baseUrl, text } from "@/lib/text";

export async function GET(request: Request) {
  return text(llmsTemplate.replaceAll("{{BASE_URL}}", baseUrl(request)));
}

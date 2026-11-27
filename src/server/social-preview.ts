import {previewFontSlug, previewTags, socialPreview} from "../lib/social-preview";
import type {SocialPreview, PreviewFont} from "../lib/social-preview";

export const escapeHead = (text: string) => text.replace(/[&<>"']/g, (ch) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[ch]!);

export function withPreviewHead(html: string, preview: SocialPreview): string {
  return html.replace(/<head\b([^>]*)>([\s\S]*?)<\/head>/i, (_, attributes, head: string) => {
    const clean = head
      .replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, "")
      .replace(/<meta\b[^>]*(?:property|name)=["'](?:og:[^"']*|twitter:[^"']*|description|robots)["'][^>]*>/gi, "")
      .replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi, "");
    const tags = previewTags(preview).map((tag) => `<meta ${tag.property ? `property="${tag.property}"` : `name="${tag.name}"`} content="${escapeHead(tag.content)}"/>`).join("");
    return `<head${attributes}>${clean}<title>${escapeHead(preview.title)}</title><meta name="description" content="${escapeHead(preview.description)}"/><link rel="canonical" href="${escapeHead(preview.url)}"/>${tags}</head>`;
  });
}

// Only enrich the page shell. Components remain client-rendered (ssr:false).
export async function enrichPreviewResponse(request: Request, response: Response): Promise<Response> {
  if (request.method !== "GET" || !response.headers.get("content-type")?.includes("text/html") || (response.status >= 300 && response.status < 400)) return response;
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || request.headers.get("host");
  if (host && /^[a-z\d.-]+(?::\d+)?$/i.test(host)) url.host = host;
  const protocol = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (protocol === "https" || protocol === "http") url.protocol = `${protocol}:`;
  let font: PreviewFont | null | undefined;
  const slug = previewFontSlug(url.pathname);
  if (slug) {
    const {db} = await import("./db");
    const row = await db()("fonts").select("name", "description", "designer_name", "license")
      .where({slug, published: true}).whereNotNull("font_group").first().catch(() => undefined);
    font = row ? {name: row.name, description: row.description, designerName: row.designer_name, license: row.license} : null;
  }
  const html = withPreviewHead(await response.text(), socialPreview(url, font));
  const headers = new Headers(response.headers);
  headers.delete("content-length");headers.delete("etag");
  return new Response(html, {status: response.status, statusText: response.statusText, headers});
}

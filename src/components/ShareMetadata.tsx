import {useEffect} from "react";
import {useLocation} from "@tanstack/react-router";
import {useQuery} from "@tanstack/react-query";
import {listFonts} from "../server/fonts";
import {previewFontSlug, previewTags, socialPreview} from "../lib/social-preview";

/** Keep sharing metadata current after client-side navigation as well. */
export function ShareMetadata() {
  const location = useLocation();
  const slug = previewFontSlug(location.pathname);
  const fonts = useQuery({queryKey: ["fonts"], queryFn: () => listFonts(), enabled: Boolean(slug), staleTime: 5 * 60_000});
  useEffect(() => {
    const font = slug ? fonts.data?.find((f) => f.slug === slug) ?? null : undefined;
    const preview = socialPreview(new URL(location.href, window.location.origin), font);
    document.head.querySelectorAll('meta[property^="og:"], meta[name^="twitter:"], meta[name="robots"]').forEach((element) => element.remove());
    for (const tag of previewTags(preview)) {
      const element = document.createElement("meta");
      element.setAttribute(tag.property ? "property" : "name", tag.property ?? tag.name!);
      element.content = tag.content;
      document.head.appendChild(element);
    }
    let description = document.head.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!description) {description = document.createElement("meta");description.name = "description";document.head.appendChild(description);}
    description.content = preview.description;
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {canonical = document.createElement("link");canonical.rel = "canonical";document.head.appendChild(canonical);}
    canonical.href = preview.url;
  }, [location.href, slug, fonts.data]);
  return null;
}

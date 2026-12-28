import type {ReactNode}   from "react";
import type {QueryClient} from "@tanstack/react-query";
import tokens             from "../styles/tokens.css?url";
import css                from "../styles/app.css?url";
import forms              from "../styles/forms.css?url";
import industrial         from "../styles/industrial.css?url";
import phone              from "../styles/phone.css?url";
import play               from "../styles/play.css?url";
import minimal            from "../styles/minimal.css?url";
import print              from "../styles/print.css?url";
import {NIGHT_BOOT}       from "../lib/night";
import loaderRuntime      from "../lib/metaball-runtime.js?url";
import {AuthProvider}     from "../lib/auth";
import {SiteNav}          from "../components/Site";
import {SoundProvider} from "../components/SoundControls";
import {ShareMetadata} from "../components/ShareMetadata";
import {CursorBlob} from "../components/CursorBlob";
import {PageLoading} from "../components/LoadingState";
import {
  HeadContent, Outlet, Scripts, createRootRouteWithContext,
} from "@tanstack/react-router";

// UI fonts plus one display weight of every specimen family in the
// collection — the weight its specimen is set in. A font's own page brings
// in the rest of its weights.
const FONTS = "https://fonts.googleapis.com/css2" +
  "?family=Onest:wght@100..900" +
  "&family=Inter:wght@100..900&family=Roboto:wght@900&family=Noto+Sans:wght@900" +
  "&family=IBM+Plex+Sans:wght@700&family=PT+Sans:wght@700" +
  "&family=PT+Serif:wght@700&family=Noto+Serif:wght@900" +
  "&family=Literata:wght@900&family=JetBrains+Mono:wght@400;500;600;800&family=PT+Mono" +
  "&family=Fira+Sans+Extra+Condensed:wght@900" +
  "&family=Noto+Sans+Mongolian:wght@400&display=swap";

// ssr: false — the page is drawn in the browser. The server only answers
// server functions, so production stays light and nothing renders twice.
export const Route = createRootRouteWithContext<{queryClient: QueryClient}>()({
  ssr               : false,
  pendingComponent  : PageLoading,
  head              : () => ({
    meta  : [
      {charSet: "utf-8"},
      {name: "viewport", content: "width=device-width, initial-scale=1"},
      {title: "Дармал (Darmal) — Монгол фонтын сан"},
      {name: "application-name", content: "Дармал"},
      {
        name    : "description",
        content : "Дармал — Монгол дизайнерын фонтын сан. Үгээ туршиж, Ө/Ү, ₮, №, « » " +
          "болон Монгол бичгийн дэмжлэгийг шалга. OpenType болон босоо сорьцоор харьцуул.",
      },
    ],
    links : [
      {rel: "icon", href: "/favicon.ico", sizes: "32x32"},
      {rel: "icon", href: "/favicon.svg", type: "image/svg+xml", sizes: "any"},
      {rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180"},
      {rel: "preconnect", href: "https://fonts.googleapis.com"},
      {
        rel         : "preconnect",
        href        : "https://fonts.gstatic.com",
        crossOrigin : "anonymous",
      },
      {rel: "stylesheet", href: FONTS},
      {rel: "stylesheet", href: tokens},
      {rel: "stylesheet", href: css},
      {rel: "stylesheet", href: forms},
      {rel: "stylesheet", href: industrial},
      {rel: "stylesheet", href: phone},
      {rel: "stylesheet", href: play},
      {rel: "stylesheet", href: minimal},
      {rel: "stylesheet", href: print},
    ],
  }),
  shellComponent    : Document,
  // The site is open to everyone: sign-in is only asked for on /admin.
  component         : () => <SoundProvider><AuthProvider><ShareMetadata /><Outlet /><CursorBlob /></AuthProvider></SoundProvider>,
  notFoundComponent : () => (
    <>
      <SiteNav />
      <main className="wrap f-page">
        <h1 className="f-title">Хуудас олдсонгүй</h1>
        <p className="f-lead">Цэсээс хэрэгтэй хэсгээ сонгоно уу.</p>
      </main>
    </>
  ),
});

function Document({children}: {children: ReactNode}) {
  return (
    <html lang="mn" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{__html: NIGHT_BOOT}} />
        <script type="module" src={loaderRuntime} />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

import {createMiddleware, createStart} from "@tanstack/react-start";

const sharePreviews = createMiddleware().server(async ({request, handlerType, next}) => {
  const result = await next();
  if (handlerType !== "router") return result;
  const {enrichPreviewResponse} = await import("./server/social-preview");
  return {...result, response: await enrichPreviewResponse(request, result.response)};
});

export const startInstance = createStart(() => ({requestMiddleware: [sharePreviews]}));

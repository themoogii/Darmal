import {MetaballLoader} from "./MetaballLoader";

export function LoadingState({label = "Ачааллаж байна…"}: {label?: string}) {
  return <div className="loading-state"><MetaballLoader label={label} /></div>;
}

export function PageLoading() {
  return <main className="loading-page"><MetaballLoader /></main>;
}

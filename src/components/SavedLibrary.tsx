import {DotMark} from "./Dots";
import {useEffect, useRef, useState} from "react";
import {Link} from "@tanstack/react-router";
import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {useAuth} from "../lib/auth";
import {listSavedFonts, changeSavedFonts} from "../server/saved-fonts";
import type {SavedChangeInput, SavedFonts} from "../lib/saved-fonts";
import type {ExplorerSearch} from "../lib/explorer";
import type {Font} from "../server/types";

export function useSavedLibrary() {
  const {user, loading, logout} = useAuth();
  const cache = useQueryClient();
  const query = useQuery({queryKey: ["saved-fonts", user?.id], queryFn: () => listSavedFonts(), enabled: !!user, retry: false});
  const mutation = useMutation({mutationFn: (data: SavedChangeInput) => changeSavedFonts({data}),
    onSuccess: async () => {await cache.invalidateQueries({queryKey: ["saved-fonts", user?.id]});}});
  return {user, loading, logout, query, mutation, data: user ? query.data : undefined};
}
type Saved = ReturnType<typeof useSavedLibrary>;
type Change = (s: ExplorerSearch) => void;

export function SavedLibraryPanel({saved, s, onChange: set}: {saved: Saved; s: ExplorerSearch; onChange: Change}) {
  const [name, setName] = useState("");
  const {user, query, mutation, data} = saved;
  const collection = data?.collections.find(c => c.id === s.collection);
  return <section className="saved-library" aria-label="Saved fonts">
    {!user ? <p className="tool-note"><Link to="/login" search={{next: "library"}}>Sign in</Link> to save favourites and create private font collections.</p> : <>
      <div className="card-actions" role="group" aria-label="Library source">
        <button className="setting-choice" aria-pressed={!s.saved} onClick={() => set({saved: undefined, collection: undefined})}>All fonts</button>
        <button className="setting-choice" aria-pressed={s.saved === "favourites"} onClick={() => set({saved: "favourites", collection: undefined, cats: undefined})}>Favourites</button>
        <button className="setting-choice" aria-pressed={s.saved === "collections"} onClick={() => set({saved: "collections", cats: undefined})}>Collections</button>
        <button className="filter-reset" disabled={mutation.isPending} onClick={() => void saved.logout().then(() => set({saved: undefined, collection: undefined}))}>Sign out</button>
      </div>
      {query.isPending && <p role="status">Loading saved fonts…</p>}
      {query.isError && <div><p role="alert">Could not load saved fonts.</p><button className="pill" onClick={() => void query.refetch()}>Try again</button></div>}
      {s.saved === "collections" && data && <div className="collection-manager">
        <div className="card-actions" aria-label="Your collections">{data.collections.map(c => <button key={c.id} className="sample-choice" aria-pressed={c.id === s.collection}
          onClick={() => set({collection: c.id, cats: undefined})}>{c.name} · {c.fontIds.length}</button>)}</div>
        <form className="collection-form" noValidate onSubmit={e => {e.preventDefault();mutation.mutate({action: "create", name}, {onSuccess: result => {setName("");set({collection: result.id, cats: undefined});}});}}>
          <label className="f-field"><span className="f-label">New collection</span><input className="f-input" maxLength={80} value={name} onChange={e => setName(e.target.value)} /></label>
          <button className="pill" disabled={mutation.isPending || !name.trim()} type="submit">Create collection</button>
        </form>
        {collection ? <CollectionEditor key={collection.id} collection={collection} saved={saved} onDeleted={() => set({collection: undefined})} /> : <p className="tool-note">{s.collection ? "Collection not found. Choose one of your collections." : "Create or choose a collection, then add fonts using each font’s Collections button."}</p>}
      </div>}
      {mutation.isError && <p role="alert">{mutation.error instanceof Error ? mutation.error.message : "Could not save. Please retry."}</p>}
    </>}
  </section>;
}

function CollectionEditor({collection, saved, onDeleted}: {collection: SavedFonts["collections"][number]; saved: Saved; onDeleted: () => void}) {
  const [name, setName] = useState(collection.name);
  const [deleting, setDeleting] = useState(false);
  const {mutation} = saved;
  return <div className="collection-edit">
    <form className="collection-form" noValidate onSubmit={e => {e.preventDefault();mutation.mutate({action: "rename", collectionId: collection.id, name});}}>
      <label className="f-field"><span className="f-label">Collection name</span><input className="f-input" maxLength={80} value={name} onChange={e => setName(e.target.value)} /></label>
      <button className="pill" disabled={mutation.isPending || !name.trim() || name.trim() === collection.name}>Rename</button>
      <button className="pill" type="button" disabled={mutation.isPending} onClick={() => setDeleting(!deleting)}>Delete collection</button>
    </form>
    {deleting && <div className="card-actions"><p>Delete “{collection.name}”? Your fonts and favourites will be kept.</p>
      <button className="pill" disabled={mutation.isPending} onClick={() => mutation.mutate({action: "delete", collectionId: collection.id}, {onSuccess: onDeleted})}>Delete permanently</button>
      <button className="pill" disabled={mutation.isPending} onClick={() => setDeleting(false)}>Cancel</button></div>}
  </div>;
}

export function SaveFontActions({font, saved}: {font: Font; saved: Saved}) {
  const {user, data, mutation, query} = saved;
  const picker = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {if (picker.current && !picker.current.contains(e.target as Node)) picker.current.open = false;};
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !picker.current) return;
      if (picker.current.contains(document.activeElement)) picker.current.querySelector("summary")?.focus();
      picker.current.open = false;
    };
    document.addEventListener("pointerdown", outside);document.addEventListener("keydown", escape);
    return () => {document.removeEventListener("pointerdown", outside);document.removeEventListener("keydown", escape);};
  }, [open]);
  if (!user) return null;
  const favourite = data?.favourites.includes(font.id) ?? false;
  return <div className="font-save-actions">
    <button className="sample-choice" aria-label={`${favourite ? "Unfavourite" : "Favourite"} ${font.name}`} aria-pressed={favourite}
      disabled={mutation.isPending || !data || query.isError} onClick={() => mutation.mutate({action: "favourite", fontId: font.id, saved: !favourite})}><DotMark name={favourite ? "hearted" : "heart"} /> {favourite ? "Saved" : "Favourite"}</button>
    <details ref={picker} className="font-collection-picker" onToggle={e => setOpen(e.currentTarget.open)}><summary className="sample-choice">Collections<span className="sr"> for {font.name}</span></summary>
      <div className="collection-choices">{data?.collections.length ? data.collections.map(c => <button key={c.id} className="sample-choice" disabled={mutation.isPending}
        aria-pressed={c.fontIds.includes(font.id)} onClick={() => mutation.mutate({action: "membership", fontId: font.id, collectionId: c.id, saved: !c.fontIds.includes(font.id)})}>{c.fontIds.includes(font.id) ? "✓ " : "+ "}{c.name}</button>)
        : <p className="tool-note">Create a collection in the Collections section above.</p>}</div>
    </details>
  </div>;
}

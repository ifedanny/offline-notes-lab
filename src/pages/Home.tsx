import { useEffect, useMemo, useState, type FormEvent } from "react";

type Note = {
  id: number;
  title: string;
  body: string;
  updated: string;
  tag?: string;
  favorite?: boolean;
  pinned?: boolean;
  archived?: boolean;
};

type View = "all" | "favorites" | "recent" | "archived";

const starterNotes: Note[] = [
  {
    id: 1,
    title: "What makes a PWA?",
    body: "A manifest, a service worker, and a reliable user experience.",
    updated: "Today",
    tag: "Ideas",
    pinned: true,
  },
];

const cardColors = ["peach", "sage", "lavender", "rose", "sand", "blue"];

function readNotes(): Note[] {
  try {
    const saved = localStorage.getItem("notes");
    if (!saved) return starterNotes;
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return starterNotes;
    return parsed.map((note) => ({
      ...note,
      tag: typeof note.tag === "string" ? note.tag : "Ideas",
      favorite: Boolean(note.favorite),
      pinned: Boolean(note.pinned),
      archived: Boolean(note.archived),
    })) as Note[];
  } catch {
    return starterNotes;
  }
}

export default function Home() {
  const [notes, setNotes] = useState<Note[]>(readNotes);
  const [online, setOnline] = useState(() => navigator.onLine);
  const [search, setSearch] = useState("");
  const [view, setView] = useState<View>("all");
  const [activeTag, setActiveTag] = useState("All tags");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tag, setTag] = useState("Ideas");

  useEffect(() => {
    try {
      localStorage.setItem("notes", JSON.stringify(notes));
    } catch (error) {
      console.warn("Could not save notes locally", error);
    }
  }, [notes]);

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const tags = useMemo(
    () => ["All tags", ...Array.from(new Set(notes.map((note) => note.tag || "Ideas")))],
    [notes],
  );

  const visibleNotes = useMemo(() => {
    const query = search.trim().toLowerCase();
    return notes
      .filter((note) => {
        if (view === "favorites" && !note.favorite) return false;
        if (view === "archived" && !note.archived) return false;
        if (view !== "archived" && note.archived) return false;
        if (view === "recent" && !note.updated) return false;
        if (activeTag !== "All tags" && (note.tag || "Ideas") !== activeTag) return false;
        return !query || `${note.title} ${note.body} ${note.tag || ""}`.toLowerCase().includes(query);
      })
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [notes, view, activeTag, search]);

  function openNewNote() {
    setEditingId(null);
    setTitle("");
    setBody("");
    setTag("Ideas");
    setEditorOpen(true);
  }

  function openEditNote(note: Note) {
    setEditingId(note.id);
    setTitle(note.title);
    setBody(note.body);
    setTag(note.tag || "Ideas");
    setEditorOpen(true);
  }

  function saveNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() && !body.trim()) return;
    const updated = "Just now";
    if (editingId !== null) {
      setNotes((current) => current.map((note) => note.id === editingId
        ? { ...note, title: title.trim() || "Untitled note", body: body.trim(), tag, updated }
        : note));
    } else {
      setNotes((current) => [{
        id: Date.now(), title: title.trim() || "Untitled note", body: body.trim(), tag, updated,
      }, ...current]);
    }
    setEditorOpen(false);
  }

  function updateNote(id: number, patch: Partial<Note>) {
    setNotes((current) => current.map((note) => note.id === id ? { ...note, ...patch } : note));
  }

  const pinnedCount = notes.filter((note) => note.pinned && !note.archived).length;
  const activeCount = notes.filter((note) => !note.archived).length;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <div className="brand">note.lab<span>.</span></div>
          <p>A quieter place to think</p>
        </div>
        <button className="new-note-button sidebar-new" onClick={openNewNote}>＋ <span>New note</span></button>

        <div className="side-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Workspace navigation">
          <button className={view === "all" ? "nav-item active" : "nav-item"} onClick={() => setView("all")}><span className="nav-icon">▦</span>All notes<span className="nav-count">{activeCount}</span></button>
          <button className={view === "favorites" ? "nav-item active" : "nav-item"} onClick={() => setView("favorites")}><span className="nav-icon">☆</span>Favorites<span className="nav-count">{notes.filter((n) => n.favorite).length}</span></button>
          <button className={view === "recent" ? "nav-item active" : "nav-item"} onClick={() => setView("recent")}><span className="nav-icon">◷</span>Recent</button>
          <button className={view === "archived" ? "nav-item active" : "nav-item"} onClick={() => setView("archived")}><span className="nav-icon">▤</span>Archived</button>
        </nav>

        <div className="side-label tags-label">YOUR TAGS</div>
        <div className="tag-list">
          {tags.map((item, index) => (
            <button key={item} className={activeTag === item ? "tag-filter selected" : "tag-filter"} onClick={() => { setActiveTag(item); setView("all"); }}>
              <span className={`tag-dot dot-${index % 3}`} />{item}
            </button>
          ))}
        </div>
        <div className="sidebar-bottom">
          <div className="saved-status"><span />Everything saved offline</div>
          <div className="profile"><span className="avatar">DB</span><span>Daniel Bonojo</span></div>
        </div>
      </aside>

      <main className="workspace">
        <div className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> {view === "all" ? "All notes" : view[0].toUpperCase() + view.slice(1)}</div>
          <label className="search-box"><span>⌕</span><input aria-label="Search notes" placeholder="Search your notes..." value={search} onChange={(event) => setSearch(event.target.value)} /></label>
          <div className="top-profile"><span className="avatar light-avatar">DB</span><span>Daniel</span></div>
        </div>

        <div className="content-area">
          <section className="welcome-row">
            <div>
              <h1>Your thoughts,<br />in one place.</h1>
              <p className="welcome-copy">A little space for everything on your mind.</p>
              <div className="offline-pill"><span />{online ? "Available offline" : "You're offline · Notes are safe"}</div>
            </div>
            <button className="new-note-button create-button" onClick={openNewNote}>＋ <span>Create note</span></button>
          </section>

          <section className="stats-row" aria-label="Note statistics">
            <div className="stat-card"><strong>{activeCount}</strong><span>Total notes</span></div>
            <div className="stat-card"><strong>{String(pinnedCount).padStart(2, "0")}</strong><span>Pinned notes</span></div>
            <div className="stat-card"><strong>100%</strong><span>Saved locally</span></div>
          </section>

          <section className="notes-section">
            <div className="section-heading">
              <div><h2>{view === "all" ? "Your notes" : view === "favorites" ? "Your favorites" : view === "archived" ? "Archived notes" : "Recent notes"}</h2><p>{search ? `Search results for “${search}”` : "Recently updated"}</p></div>
              <span className="sort-label">↕ <span>Recently edited</span></span>
            </div>
            {visibleNotes.length ? (
              <div className="notes-grid">
                {visibleNotes.map((note, index) => (
                  <article className={`note-card ${cardColors[index % cardColors.length]}`} key={note.id}>
                    <div className="note-card-actions">
                      <button aria-label={note.favorite ? "Remove from favorites" : "Add to favorites"} title="Favorite" onClick={() => updateNote(note.id, { favorite: !note.favorite })}>{note.favorite ? "★" : "☆"}</button>
                      <button aria-label={note.pinned ? "Unpin note" : "Pin note"} title="Pin" onClick={() => updateNote(note.id, { pinned: !note.pinned })}>{note.pinned ? "📌" : "⌖"}</button>
                      <button aria-label="Archive note" title="Archive" onClick={() => updateNote(note.id, { archived: !note.archived })}>⌑</button>
                    </div>
                    <button className="note-open" onClick={() => openEditNote(note)}>
                      <strong>{note.title || "Untitled note"}</strong>
                      <span className="note-body">{note.body || "No additional text"}</span>
                      <span className="note-meta">{note.tag || "Ideas"} <i>·</i> {note.updated || "Recently"}</span>
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-state"><span>✎</span><h3>No notes found</h3><p>{search ? "Try a different search term." : "Create your first note and give your thoughts a home."}</p><button className="new-note-button" onClick={openNewNote}>＋ <span>Create note</span></button></div>
            )}
          </section>
        </div>
      </main>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        <button className={view === "all" ? "mobile-nav-active" : ""} onClick={() => setView("all")}><span>▦</span>Notes</button>
        <button className={view === "favorites" ? "mobile-nav-active" : ""} onClick={() => setView("favorites")}><span>☆</span>Saved</button>
        <button onClick={openNewNote}><span>＋</span>New</button>
        <button onClick={() => setView("archived")}><span>⚙</span>More</button>
      </nav>

      {editorOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditorOpen(false); }}>
          <form className="note-editor" onSubmit={saveNote}>
            <div className="editor-heading"><div><span className="editor-kicker">YOUR WORKSPACE</span><h2>{editingId === null ? "Create a note" : "Edit note"}</h2></div><button type="button" className="close-editor" onClick={() => setEditorOpen(false)} aria-label="Close editor">×</button></div>
            <label>Title<input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Give your note a title" /></label>
            <label>What's on your mind?<textarea rows={7} value={body} onChange={(event) => setBody(event.target.value)} placeholder="Start writing..." /></label>
            <label>Tag<select value={tag} onChange={(event) => setTag(event.target.value)}>{["Ideas", "School", "Personal", ...tags.filter((item) => item !== "All tags" && !["Ideas", "School", "Personal"].includes(item))].map((item) => <option key={item}>{item}</option>)}</select></label>
            <div className="editor-actions"><button type="button" className="cancel-button" onClick={() => setEditorOpen(false)}>Cancel</button><button type="submit" className="new-note-button">Save locally</button></div>
          </form>
        </div>
      )}
    </div>
  );
}

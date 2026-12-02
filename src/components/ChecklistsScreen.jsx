import { useState } from 'react'
import { Check, ChevronLeft, ChevronRight, ListChecks, Plus, Trash2, X } from 'lucide-react'
import EmptyState from './EmptyState.jsx'
import Sheet from './Sheet.jsx'

// Simple named tick-off lists (shopping, packing, ...). Two levels: an overview
// of your lists, and a list you open to add/tick/clear items. Deliberately
// lightweight — no due dates, people or reminders; that's what To-dos are for.
export default function ChecklistsScreen({
  tabs,
  data,
  addChecklist,
  renameChecklist,
  removeChecklist,
  addChecklistItem,
  toggleChecklistItem,
  removeChecklistItem,
  clearCheckedItems,
}) {
  const checklists = data.checklists || []
  const [openId, setOpenId] = useState(null)
  const [naming, setNaming] = useState(false) // creating a new list
  const open = openId ? checklists.find((l) => l.id === openId) : null

  // The open list was deleted (or never existed) — fall back to the overview.
  if (openId && !open) {
    return (
      <Overview
        tabs={tabs}
        checklists={checklists}
        onOpen={setOpenId}
        onNew={() => setNaming(true)}
        naming={naming}
        setNaming={setNaming}
        addChecklist={(name) => setOpenId(addChecklist(name))}
      />
    )
  }

  if (open) {
    return (
      <ListDetail
        tabs={tabs}
        list={open}
        onBack={() => setOpenId(null)}
        onRename={(name) => renameChecklist(open.id, name)}
        onDelete={() => {
          removeChecklist(open.id)
          setOpenId(null)
        }}
        onAddItem={(text) => addChecklistItem(open.id, text)}
        onToggleItem={(itemId) => toggleChecklistItem(open.id, itemId)}
        onRemoveItem={(itemId) => removeChecklistItem(open.id, itemId)}
        onClearChecked={() => clearCheckedItems(open.id)}
      />
    )
  }

  return (
    <Overview
      tabs={tabs}
      checklists={checklists}
      onOpen={setOpenId}
      onNew={() => setNaming(true)}
      naming={naming}
      setNaming={setNaming}
      addChecklist={(name) => setOpenId(addChecklist(name))}
    />
  )
}

function Overview({ tabs, checklists, onOpen, onNew, naming, setNaming, addChecklist }) {
  return (
    <div className="screen">
      <header className="screen-header screen-header-row planner-header">
        {tabs || <h1>Lists</h1>}
        <button type="button" className="primary-button" onClick={onNew}>
          <Plus size={18} aria-hidden="true" /> New
        </button>
      </header>

      {checklists.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No lists yet"
          hint="A shopping list, a packing list, party bits — anything you tick off as you go."
        />
      ) : (
        <ul className="checklist-cards">
          {checklists.map((list) => {
            const total = list.items.length
            const done = list.items.filter((it) => it.done).length
            return (
              <li key={list.id}>
                <button type="button" className="card checklist-card" onClick={() => onOpen(list.id)}>
                  <span className="checklist-card-main">
                    <span className="checklist-card-name">{list.name}</span>
                    <span className="checklist-card-sub muted">
                      {total === 0
                        ? 'Empty'
                        : done === total
                          ? `All done · ${total}`
                          : `${total - done} left · ${total}`}
                    </span>
                  </span>
                  <ChevronRight size={20} aria-hidden="true" className="checklist-card-arrow" />
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {naming && (
        <NewListSheet
          onCreate={(name) => {
            addChecklist(name)
            setNaming(false)
          }}
          onClose={() => setNaming(false)}
        />
      )}
    </div>
  )
}

function NewListSheet({ onCreate, onClose }) {
  const [name, setName] = useState('')
  const submit = (e) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    onCreate(trimmed)
  }
  return (
    <Sheet title="New list" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <label>
          List name
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Shopping" autoFocus required />
        </label>
        <div className="form-actions">
          <button type="submit" className="primary-button" disabled={!name.trim()}>
            Create
          </button>
        </div>
      </form>
    </Sheet>
  )
}

function ListDetail({ tabs, list, onBack, onRename, onDelete, onAddItem, onToggleItem, onRemoveItem, onClearChecked }) {
  const [text, setText] = useState('')
  const [editingName, setEditingName] = useState(false)
  const [name, setName] = useState(list.name)

  // Unticked first (insertion order), ticked sink to the bottom.
  const active = list.items.filter((it) => !it.done)
  const done = list.items.filter((it) => it.done)
  const ordered = [...active, ...done]

  const addItem = (e) => {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return
    onAddItem(trimmed)
    setText('')
  }

  const saveName = () => {
    const trimmed = name.trim()
    if (trimmed && trimmed !== list.name) onRename(trimmed)
    else setName(list.name)
    setEditingName(false)
  }

  return (
    <div className="screen">
      <header className="screen-header screen-header-row planner-header">
        {tabs || <h1>Lists</h1>}
      </header>

      <section className="card checklist-detail">
        <div className="checklist-detail-head">
          <button type="button" className="icon-button" aria-label="Back to lists" onClick={onBack}>
            <ChevronLeft size={20} />
          </button>
          {editingName ? (
            <input
              className="checklist-name-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={saveName}
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveName()
                if (e.key === 'Escape') {
                  setName(list.name)
                  setEditingName(false)
                }
              }}
              aria-label="List name"
              autoFocus
            />
          ) : (
            <button type="button" className="checklist-name" onClick={() => setEditingName(true)}>
              {list.name}
            </button>
          )}
          <button
            type="button"
            className="icon-button"
            aria-label={`Delete “${list.name}” list`}
            onClick={() => {
              if (window.confirm(`Delete the “${list.name}” list?`)) onDelete()
            }}
          >
            <Trash2 size={18} />
          </button>
        </div>

        <form className="checklist-add" onSubmit={addItem}>
          <input
            className="checklist-add-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Add an item"
            aria-label="Add an item"
          />
          <button type="submit" className="icon-button checklist-add-btn" aria-label="Add" disabled={!text.trim()}>
            <Plus size={20} />
          </button>
        </form>

        {ordered.length === 0 ? (
          <p className="muted checklist-empty">Nothing on this list yet — add the first item above.</p>
        ) : (
          <ul className="checklist-items">
            {ordered.map((item) => (
              <li key={item.id} className={`checklist-item${item.done ? ' is-done' : ''}`}>
                <button
                  type="button"
                  className="todo-check"
                  role="checkbox"
                  aria-checked={item.done}
                  aria-label={item.done ? `Untick ${item.text}` : `Tick ${item.text}`}
                  onClick={() => onToggleItem(item.id)}
                >
                  {item.done && <Check size={14} aria-hidden="true" />}
                </button>
                <span className="checklist-item-text">{item.text}</span>
                <button
                  type="button"
                  className="checklist-item-remove"
                  aria-label={`Remove ${item.text}`}
                  onClick={() => onRemoveItem(item.id)}
                >
                  <X size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}

        {done.length > 0 && (
          <div className="checklist-foot">
            <button type="button" className="link-button" onClick={onClearChecked}>
              Clear ticked ({done.length})
            </button>
          </div>
        )}
      </section>
    </div>
  )
}

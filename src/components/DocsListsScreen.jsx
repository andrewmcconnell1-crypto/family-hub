import ChecklistsScreen from './ChecklistsScreen.jsx'
import DocumentsScreen from './DocumentsScreen.jsx'
import TodosScreen from './TodosScreen.jsx'

const MODES = [
  { id: 'documents', label: 'Docs' },
  { id: 'todos', label: 'To-dos' },
  { id: 'lists', label: 'Lists' },
]

// The "Docs & Lists" bottom-bar tab: documents, to-dos and tick-off lists
// share it with pill tabs at the top. The active view is owned by App
// (persisted per device) so Home's shortcut links can deep-link to it.
export default function DocsListsScreen({ mode, onModeChange, store, focus }) {
  const activeTodoCount = store.data.todos.filter((todo) => !todo.done).length

  const tabs = (
    <div className="mode-tabs" role="tablist" aria-label="Docs & lists views">
      {MODES.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={mode === item.id}
          className={`mode-tab${mode === item.id ? ' active' : ''}`}
          onClick={() => onModeChange(item.id)}
        >
          {item.label}
          {item.id === 'todos' && activeTodoCount > 0 && (
            <span className="mode-tab-count">{activeTodoCount}</span>
          )}
        </button>
      ))}
    </div>
  )

  if (mode === 'todos') {
    return (
      <TodosScreen
        tabs={tabs}
        data={store.data}
        addTodo={store.addTodo}
        updateTodo={store.updateTodo}
        toggleTodo={store.toggleTodo}
        moveTodoToIndex={store.moveTodoToIndex}
        removeTodo={store.removeTodo}
        clearDoneTodos={store.clearDoneTodos}
        focus={focus?.kind === 'todo' ? focus : null}
      />
    )
  }

  if (mode === 'lists') {
    return (
      <ChecklistsScreen
        tabs={tabs}
        data={store.data}
        addChecklist={store.addChecklist}
        renameChecklist={store.renameChecklist}
        removeChecklist={store.removeChecklist}
        addChecklistItem={store.addChecklistItem}
        toggleChecklistItem={store.toggleChecklistItem}
        removeChecklistItem={store.removeChecklistItem}
        clearCheckedItems={store.clearCheckedItems}
      />
    )
  }

  return (
    <DocumentsScreen
      tabs={tabs}
      data={store.data}
      addDocument={store.addDocument}
      updateDocument={store.updateDocument}
      removeDocument={store.removeDocument}
    />
  )
}

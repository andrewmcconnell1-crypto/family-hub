import CalendarScreen from './CalendarScreen.jsx'
import WeekScreen from './WeekScreen.jsx'

const MODES = [
  { id: 'week', label: 'Week' },
  { id: 'calendar', label: 'Calendar' },
]

// The "Calendar" bottom-bar tab: the Week board and the month Calendar share
// it with Bistro-style pill tabs at the top. The active view is owned by App
// (persisted per device) so Home's shortcut links can deep-link and it reopens
// where you left it. (To-dos and Lists live on the Docs tab.)
export default function PlannerScreen({ mode, onModeChange, store, externalOccurrences, focus }) {
  const tabs = (
    <div className="mode-tabs" role="tablist" aria-label="Calendar views">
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
        </button>
      ))}
    </div>
  )

  if (mode === 'calendar') {
    return (
      <CalendarScreen
        tabs={tabs}
        data={store.data}
        addEvent={store.addEvent}
        updateEvent={store.updateEvent}
        removeEvent={store.removeEvent}
        skipEventOccurrence={store.skipEventOccurrence}
        externalOccurrences={externalOccurrences}
        focus={focus?.kind === 'event' || focus?.kind === 'date' ? focus : null}
      />
    )
  }

  return (
    <WeekScreen
      tabs={tabs}
      data={store.data}
      addEvent={store.addEvent}
      updateEvent={store.updateEvent}
      removeEvent={store.removeEvent}
      skipEventOccurrence={store.skipEventOccurrence}
      toggleTodo={store.toggleTodo}
      addPlanItem={store.addPlanItem}
      updatePlanItem={store.updatePlanItem}
      removePlanItem={store.removePlanItem}
      copyWeekPlan={store.copyWeekPlan}
      externalOccurrences={externalOccurrences}
    />
  )
}

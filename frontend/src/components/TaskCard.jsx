import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Calendar, GripVertical } from 'lucide-react';
import { format, isPast, isToday } from 'date-fns';

export default function TaskCard({ task, onClick }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1
  };

  const getDueDateClass = () => {
    if (!task.due_date) return '';
    const date = new Date(task.due_date);
    if (task.status === 'completed') return '';
    if (isPast(date) && !isToday(date)) return 'overdue';
    return '';
  };

  const formatDueDate = () => {
    if (!task.due_date) return null;
    const date = new Date(task.due_date);
    if (isToday(date)) return 'Today';
    return format(date, 'MMM d');
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`task-card ${isDragging ? 'dragging' : ''}`}
      onClick={() => onClick?.(task)}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
        <button
          className="btn btn-ghost"
          style={{ padding: '2px', cursor: 'grab', color: 'var(--gray-400)' }}
          {...attributes}
          {...listeners}
        >
          <GripVertical size={16} />
        </button>
        <div style={{ flex: 1 }}>
          <div className="task-title">{task.title}</div>
          <div className="task-meta">
            <span className={`task-priority priority-${task.priority}`}>
              {task.priority}
            </span>
            {task.due_date && (
              <span className={`task-due-date ${getDueDateClass()}`}>
                <Calendar size={12} />
                {formatDueDate()}
              </span>
            )}
          </div>
          {task.labels && task.labels.length > 0 && (
            <div className="task-labels">
              {task.labels.map(label => (
                <span
                  key={label.id}
                  className="task-label"
                  style={{ backgroundColor: `${label.color}20`, color: label.color }}
                >
                  {label.name}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

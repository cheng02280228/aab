import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { taskAPI } from '../services/api';
import { Check, Calendar, Circle } from 'lucide-react';
import { format, isToday, isPast, isTomorrow } from 'date-fns';

export default function MyTasks() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    try {
      const { data } = await taskAPI.getMyTasks();
      setTasks(data.tasks);
    } catch (err) {
      console.error('Failed to load tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  const toggleTask = async (task) => {
    const newStatus = task.status === 'completed' ? 'todo' : 'completed';
    try {
      await taskAPI.update(task.id, { status: newStatus });
      setTasks(prev =>
        prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t)
      );
    } catch (err) {
      console.error('Failed to update task:', err);
    }
  };

  const filteredTasks = tasks.filter(task => {
    switch (filter) {
      case 'todo':
        return task.status !== 'completed';
      case 'completed':
        return task.status === 'completed';
      case 'overdue':
        return task.status !== 'completed' && task.due_date && isPast(new Date(task.due_date)) && !isToday(new Date(task.due_date));
      default:
        return true;
    }
  });

  const formatDueDate = (date) => {
    if (!date) return null;
    const d = new Date(date);
    if (isToday(d)) return 'Today';
    if (isTomorrow(d)) return 'Tomorrow';
    return format(d, 'MMM d');
  };

  const getDueDateClass = (task) => {
    if (!task.due_date || task.status === 'completed') return '';
    const d = new Date(task.due_date);
    if (isPast(d) && !isToday(d)) return 'overdue';
    return '';
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">My Tasks</h1>
        <p className="page-subtitle">All tasks assigned to you across projects</p>
      </div>

      <div className="page-content">
        <div className="tabs">
          <button
            className={`tab ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All ({tasks.length})
          </button>
          <button
            className={`tab ${filter === 'todo' ? 'active' : ''}`}
            onClick={() => setFilter('todo')}
          >
            To Do ({tasks.filter(t => t.status !== 'completed').length})
          </button>
          <button
            className={`tab ${filter === 'completed' ? 'active' : ''}`}
            onClick={() => setFilter('completed')}
          >
            Completed ({tasks.filter(t => t.status === 'completed').length})
          </button>
          <button
            className={`tab ${filter === 'overdue' ? 'active' : ''}`}
            onClick={() => setFilter('overdue')}
          >
            Overdue ({tasks.filter(t => t.status !== 'completed' && t.due_date && isPast(new Date(t.due_date)) && !isToday(new Date(t.due_date))).length})
          </button>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="empty-state">
            <Check />
            <h3>No tasks found</h3>
            <p>
              {filter === 'all'
                ? "You don't have any tasks assigned to you yet."
                : `No ${filter} tasks.`}
            </p>
          </div>
        ) : (
          <div className="task-list">
            {filteredTasks.map(task => (
              <div
                key={task.id}
                className="task-list-item"
                onClick={() => navigate(`/projects/${task.project_id}`)}
              >
                <button
                  className={`task-checkbox ${task.status === 'completed' ? 'checked' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleTask(task);
                  }}
                >
                  {task.status === 'completed' ? (
                    <Check size={14} />
                  ) : (
                    <Circle size={14} style={{ opacity: 0 }} />
                  )}
                </button>
                <div className="task-info">
                  <div className={`task-list-title ${task.status === 'completed' ? 'completed' : ''}`}>
                    {task.title}
                  </div>
                  <div className="task-project">
                    <span
                      style={{
                        display: 'inline-block',
                        width: '8px',
                        height: '8px',
                        borderRadius: '2px',
                        backgroundColor: task.project_color,
                        marginRight: '6px'
                      }}
                    />
                    {task.project_name}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span className={`task-priority priority-${task.priority}`}>
                    {task.priority}
                  </span>
                  {task.due_date && (
                    <span className={`task-due-date ${getDueDateClass(task)}`}>
                      <Calendar size={14} />
                      {formatDueDate(task.due_date)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

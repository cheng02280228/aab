import { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy
} from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import TaskCard from './TaskCard';
import { useProject } from '../context/ProjectContext';

const COLUMNS = [
  { id: 'todo', title: 'To Do' },
  { id: 'in_progress', title: 'In Progress' },
  { id: 'review', title: 'Review' },
  { id: 'completed', title: 'Completed' }
];

export default function KanbanBoard({ tasks, onTaskClick, onAddTask }) {
  const { updateTaskPositions } = useProject();
  const [activeTask, setActiveTask] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8
      }
    }),
    useSensor(KeyboardSensor)
  );

  const getTasksByStatus = (status) => {
    return tasks
      .filter(task => task.status === status)
      .sort((a, b) => a.position - b.position);
  };

  const handleDragStart = (event) => {
    const task = tasks.find(t => t.id === event.active.id);
    setActiveTask(task);
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    setActiveTask(null);

    if (!over) return;

    const activeTask = tasks.find(t => t.id === active.id);
    if (!activeTask) return;

    // Determine the target status
    let targetStatus = activeTask.status;
    let targetPosition = activeTask.position;

    // Check if dropped over a column
    const columnIds = COLUMNS.map(c => c.id);
    if (columnIds.includes(over.id)) {
      targetStatus = over.id;
      const tasksInColumn = getTasksByStatus(targetStatus);
      targetPosition = tasksInColumn.length;
    } else {
      // Dropped over another task
      const overTask = tasks.find(t => t.id === over.id);
      if (overTask) {
        targetStatus = overTask.status;
        targetPosition = overTask.position;
      }
    }

    // Build update list
    const updates = [];
    const tasksInTargetColumn = getTasksByStatus(targetStatus)
      .filter(t => t.id !== activeTask.id);

    tasksInTargetColumn.splice(targetPosition, 0, { ...activeTask, status: targetStatus });

    tasksInTargetColumn.forEach((task, index) => {
      updates.push({
        id: task.id,
        status: targetStatus,
        position: index
      });
    });

    if (updates.length > 0) {
      await updateTaskPositions(updates);
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="kanban-board">
        {COLUMNS.map(column => {
          const columnTasks = getTasksByStatus(column.id);

          return (
            <div key={column.id} className="kanban-column">
              <div className="column-header">
                <span>{column.title}</span>
                <span className="column-count">{columnTasks.length}</span>
              </div>
              <div className="column-tasks">
                <SortableContext
                  items={columnTasks.map(t => t.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {columnTasks.map(task => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onClick={onTaskClick}
                    />
                  ))}
                </SortableContext>
                <button
                  className="add-button"
                  onClick={() => onAddTask?.(column.id)}
                >
                  <Plus size={16} />
                  Add Task
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <DragOverlay>
        {activeTask && <TaskCard task={activeTask} />}
      </DragOverlay>
    </DndContext>
  );
}

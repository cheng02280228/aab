import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useProject } from '../context/ProjectContext';
import KanbanBoard from '../components/KanbanBoard';
import TaskModal from '../components/TaskModal';
import ProjectModal from '../components/ProjectModal';
import wsService from '../services/websocket';
import { Settings, ArrowLeft, Users, Plus, Trash2, MoreVertical } from 'lucide-react';

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentProject, tasks, fetchProject, deleteProject, loading, setTasks } = useProject();

  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [initialStatus, setInitialStatus] = useState('todo');
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    fetchProject(id);
    wsService.subscribeToProject(id);

    const unsubTaskCreated = wsService.subscribe('TASK_CREATED', (data) => {
      setTasks(prev => [...prev, data.task]);
    });

    const unsubTaskUpdated = wsService.subscribe('TASK_UPDATED', (data) => {
      setTasks(prev => prev.map(t => t.id === data.task.id ? data.task : t));
    });

    const unsubTaskDeleted = wsService.subscribe('TASK_DELETED', (data) => {
      setTasks(prev => prev.filter(t => t.id !== data.taskId));
    });

    const unsubTasksReordered = wsService.subscribe('TASKS_REORDERED', (data) => {
      setTasks(data.tasks);
    });

    return () => {
      wsService.unsubscribeFromProject(id);
      unsubTaskCreated();
      unsubTaskUpdated();
      unsubTaskDeleted();
      unsubTasksReordered();
    };
  }, [id]);

  const handleTaskClick = (task) => {
    setSelectedTask(task);
    setShowTaskModal(true);
  };

  const handleAddTask = (status) => {
    setSelectedTask(null);
    setInitialStatus(status);
    setShowTaskModal(true);
  };

  const handleDeleteProject = async () => {
    if (!confirm('Are you sure you want to delete this project? All tasks will be permanently deleted.')) {
      return;
    }

    try {
      await deleteProject(id);
      navigate('/projects');
    } catch (err) {
      console.error('Failed to delete project:', err);
    }
  };

  if (loading && !currentProject) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
      </div>
    );
  }

  if (!currentProject) {
    return (
      <div className="page-content">
        <div className="empty-state">
          <h3>Project not found</h3>
          <p>The project you're looking for doesn't exist or you don't have access.</p>
          <button className="btn btn-primary" onClick={() => navigate('/projects')}>
            Back to Projects
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button className="btn btn-ghost" onClick={() => navigate('/projects')}>
            <ArrowLeft size={20} />
          </button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '4px',
                  backgroundColor: currentProject.color
                }}
              />
              <h1 className="page-title">{currentProject.name}</h1>
            </div>
            {currentProject.description && (
              <p className="page-subtitle">{currentProject.description}</p>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--gray-500)', fontSize: '14px' }}>
            <Users size={16} />
            {currentProject.members?.length || 1} members
          </div>
          <button
            className="btn btn-primary"
            onClick={() => {
              setSelectedTask(null);
              setInitialStatus('todo');
              setShowTaskModal(true);
            }}
          >
            <Plus size={18} />
            Add Task
          </button>
          <div className="dropdown" style={{ position: 'relative' }}>
            <button
              className="btn btn-ghost"
              onClick={() => setShowDropdown(!showDropdown)}
            >
              <MoreVertical size={20} />
            </button>
            {showDropdown && (
              <div className="dropdown-menu">
                <button
                  className="dropdown-item"
                  onClick={() => {
                    setShowDropdown(false);
                    setShowProjectModal(true);
                  }}
                >
                  <Settings size={16} />
                  Project Settings
                </button>
                <button
                  className="dropdown-item danger"
                  onClick={() => {
                    setShowDropdown(false);
                    handleDeleteProject();
                  }}
                >
                  <Trash2 size={16} />
                  Delete Project
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="page-content">
        <KanbanBoard
          tasks={tasks}
          onTaskClick={handleTaskClick}
          onAddTask={handleAddTask}
        />
      </div>

      <TaskModal
        isOpen={showTaskModal}
        onClose={() => {
          setShowTaskModal(false);
          setSelectedTask(null);
        }}
        task={selectedTask}
        projectId={id}
        initialStatus={initialStatus}
      />

      <ProjectModal
        isOpen={showProjectModal}
        onClose={() => setShowProjectModal(false)}
        project={currentProject}
      />
    </>
  );
}

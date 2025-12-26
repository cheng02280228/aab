import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { authAPI, taskAPI } from '../services/api';
import { useProject } from '../context/ProjectContext';
import {
  CheckSquare,
  Clock,
  AlertCircle,
  FolderKanban,
  ArrowRight,
  Calendar
} from 'lucide-react';
import { format, isToday, isPast } from 'date-fns';

export default function Dashboard() {
  const { projects, fetchProjects } = useProject();
  const [stats, setStats] = useState(null);
  const [upcomingTasks, setUpcomingTasks] = useState([]);
  const [overdueTasks, setOverdueTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsRes, upcomingRes, overdueRes] = await Promise.all([
        authAPI.getStats(),
        taskAPI.getUpcoming(7),
        taskAPI.getOverdue(),
        fetchProjects()
      ]);
      setStats(statsRes.data.stats);
      setUpcomingTasks(upcomingRes.data.tasks);
      setOverdueTasks(overdueRes.data.tasks);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
      </div>
    );
  }

  const formatDueDate = (date) => {
    const d = new Date(date);
    if (isToday(d)) return 'Today';
    return format(d, 'MMM d');
  };

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Welcome back! Here's an overview of your work.</p>
      </div>

      <div className="page-content">
        {/* Stats */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon primary">
              <CheckSquare size={24} />
            </div>
            <div className="stat-content">
              <h3>{stats?.tasks?.total || 0}</h3>
              <p>Total Tasks</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon success">
              <CheckSquare size={24} />
            </div>
            <div className="stat-content">
              <h3>{stats?.tasks?.completed || 0}</h3>
              <p>Completed</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon warning">
              <Clock size={24} />
            </div>
            <div className="stat-content">
              <h3>{stats?.tasks?.in_progress || 0}</h3>
              <p>In Progress</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon danger">
              <AlertCircle size={24} />
            </div>
            <div className="stat-content">
              <h3>{overdueTasks.length}</h3>
              <p>Overdue</p>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          {/* Upcoming Tasks */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Upcoming Tasks</h3>
              <Link to="/my-tasks" className="btn btn-ghost btn-sm">
                View all <ArrowRight size={16} />
              </Link>
            </div>
            {upcomingTasks.length === 0 ? (
              <p style={{ color: 'var(--gray-500)', fontSize: '14px' }}>
                No upcoming tasks for the next 7 days
              </p>
            ) : (
              <div className="task-list">
                {upcomingTasks.slice(0, 5).map(task => (
                  <div key={task.id} className="task-list-item" style={{ padding: '12px 0', border: 'none', borderBottom: '1px solid var(--gray-100)' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: task.project_color }} />
                    <div className="task-info">
                      <div className="task-list-title">{task.title}</div>
                      <div className="task-project">{task.project_name}</div>
                    </div>
                    <div className="task-due-date">
                      <Calendar size={14} />
                      {formatDueDate(task.due_date)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Projects */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Recent Projects</h3>
              <Link to="/projects" className="btn btn-ghost btn-sm">
                View all <ArrowRight size={16} />
              </Link>
            </div>
            {projects.length === 0 ? (
              <p style={{ color: 'var(--gray-500)', fontSize: '14px' }}>
                No projects yet. Create your first project!
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {projects.slice(0, 5).map(project => (
                  <Link
                    key={project.id}
                    to={`/projects/${project.id}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '12px',
                      borderRadius: 'var(--border-radius)',
                      textDecoration: 'none',
                      color: 'inherit',
                      transition: 'background 0.15s ease'
                    }}
                    className="project-link"
                  >
                    <div
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '8px',
                        backgroundColor: project.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <FolderKanban size={20} color="white" />
                    </div>
                    <div>
                      <div style={{ fontWeight: 500 }}>{project.name}</div>
                      <div style={{ fontSize: '13px', color: 'var(--gray-500)' }}>
                        {project.taskCount} tasks
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Overdue Tasks */}
        {overdueTasks.length > 0 && (
          <div className="card" style={{ marginTop: '24px', borderColor: 'var(--danger)' }}>
            <div className="card-header">
              <h3 className="card-title" style={{ color: 'var(--danger)' }}>
                <AlertCircle size={18} style={{ marginRight: '8px' }} />
                Overdue Tasks
              </h3>
            </div>
            <div className="task-list">
              {overdueTasks.map(task => (
                <div key={task.id} className="task-list-item" style={{ padding: '12px 0', border: 'none', borderBottom: '1px solid var(--gray-100)' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: task.project_color }} />
                  <div className="task-info">
                    <div className="task-list-title">{task.title}</div>
                    <div className="task-project">{task.project_name}</div>
                  </div>
                  <span className="badge badge-danger">
                    {format(new Date(task.due_date), 'MMM d')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

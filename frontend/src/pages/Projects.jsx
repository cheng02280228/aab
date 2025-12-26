import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProject } from '../context/ProjectContext';
import ProjectModal from '../components/ProjectModal';
import { Plus, Users, CheckSquare, FolderKanban } from 'lucide-react';

export default function Projects() {
  const navigate = useNavigate();
  const { projects, fetchProjects, loading } = useProject();
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const filteredProjects = projects.filter(project =>
    project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    project.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading && projects.length === 0) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <p className="page-subtitle">Manage your projects and teams</p>
      </div>

      <div className="page-content">
        <div className="action-bar">
          <div className="action-bar-left">
            <input
              type="text"
              className="search-input"
              placeholder="Search projects..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={18} />
            New Project
          </button>
        </div>

        {filteredProjects.length === 0 ? (
          <div className="empty-state">
            <FolderKanban />
            <h3>No projects yet</h3>
            <p>Create your first project to get started organizing your tasks.</p>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              <Plus size={18} />
              Create Project
            </button>
          </div>
        ) : (
          <div className="projects-grid">
            {filteredProjects.map(project => (
              <div
                key={project.id}
                className="project-card"
                onClick={() => navigate(`/projects/${project.id}`)}
              >
                <div className="project-header">
                  <div className="project-color" style={{ backgroundColor: project.color }} />
                  <div>
                    <h3 className="project-name">{project.name}</h3>
                  </div>
                </div>
                {project.description && (
                  <p className="project-description">{project.description}</p>
                )}
                <div className="project-meta">
                  <span>
                    <CheckSquare size={14} />
                    {project.taskCount} tasks
                  </span>
                  <span>
                    <Users size={14} />
                    {project.memberCount} members
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ProjectModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
      />
    </>
  );
}

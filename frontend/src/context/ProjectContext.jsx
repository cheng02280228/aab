import { createContext, useContext, useState, useCallback } from 'react';
import { projectAPI, taskAPI, labelAPI } from '../services/api';

const ProjectContext = createContext(null);

export function ProjectProvider({ children }) {
  const [projects, setProjects] = useState([]);
  const [currentProject, setCurrentProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [labels, setLabels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchProjects = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await projectAPI.getAll();
      setProjects(data.projects);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to fetch projects');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchProject = useCallback(async (id) => {
    try {
      setLoading(true);
      const [projectRes, tasksRes, labelsRes] = await Promise.all([
        projectAPI.getOne(id),
        taskAPI.getAll({ projectId: id }),
        labelAPI.getAll(id)
      ]);
      setCurrentProject(projectRes.data.project);
      setTasks(tasksRes.data.tasks);
      setLabels(labelsRes.data.labels);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to fetch project');
    } finally {
      setLoading(false);
    }
  }, []);

  const createProject = useCallback(async (data) => {
    const { data: result } = await projectAPI.create(data);
    setProjects(prev => [result.project, ...prev]);
    return result.project;
  }, []);

  const updateProject = useCallback(async (id, data) => {
    const { data: result } = await projectAPI.update(id, data);
    setProjects(prev => prev.map(p => p.id === id ? result.project : p));
    if (currentProject?.id === id) {
      setCurrentProject(result.project);
    }
    return result.project;
  }, [currentProject]);

  const deleteProject = useCallback(async (id) => {
    await projectAPI.delete(id);
    setProjects(prev => prev.filter(p => p.id !== id));
    if (currentProject?.id === id) {
      setCurrentProject(null);
    }
  }, [currentProject]);

  const createTask = useCallback(async (data) => {
    const { data: result } = await taskAPI.create(data);
    setTasks(prev => [...prev, result.task]);
    return result.task;
  }, []);

  const updateTask = useCallback(async (id, data) => {
    const { data: result } = await taskAPI.update(id, data);
    setTasks(prev => prev.map(t => t.id === id ? result.task : t));
    return result.task;
  }, []);

  const deleteTask = useCallback(async (id) => {
    await taskAPI.delete(id);
    setTasks(prev => prev.filter(t => t.id !== id));
  }, []);

  const updateTaskPositions = useCallback(async (taskUpdates) => {
    const { data: result } = await taskAPI.updatePositions(taskUpdates);
    setTasks(result.tasks);
  }, []);

  const createLabel = useCallback(async (data) => {
    const { data: result } = await labelAPI.create(data);
    setLabels(prev => [...prev, result.label]);
    return result.label;
  }, []);

  const value = {
    projects,
    currentProject,
    tasks,
    labels,
    loading,
    error,
    fetchProjects,
    fetchProject,
    createProject,
    updateProject,
    deleteProject,
    createTask,
    updateTask,
    deleteTask,
    updateTaskPositions,
    createLabel,
    setTasks,
    setError
  };

  return (
    <ProjectContext.Provider value={value}>
      {children}
    </ProjectContext.Provider>
  );
}

export function useProject() {
  const context = useContext(ProjectContext);
  if (!context) {
    throw new Error('useProject must be used within a ProjectProvider');
  }
  return context;
}

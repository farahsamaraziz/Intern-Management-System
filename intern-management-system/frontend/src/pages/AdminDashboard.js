import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [interns, setInterns] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [selectedIntern, setSelectedIntern] = useState(null);
  const [error, setError] = useState('');

  // New intern form state
  const [newIntern, setNewIntern] = useState({ name: '', email: '', password: '', department: '' });
  // New task form state
  const [newTask, setNewTask] = useState({ title: '', description: '', assignedTo: '', deadline: '' });

  const loadInterns = async () => {
    try {
      const { data } = await api.get('/interns');
      setInterns(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load interns');
    }
  };

  const loadTasks = async (internId) => {
    try {
      const { data } = await api.get('/tasks', { params: internId ? { internId } : {} });
      setTasks(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tasks');
    }
  };

  useEffect(() => {
    loadInterns();
    loadTasks();
  }, []);

  const handleAddIntern = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/auth/register-intern', newIntern);
      setNewIntern({ name: '', email: '', password: '', department: '' });
      loadInterns();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add intern');
    }
  };

  const handleRemoveIntern = async (id) => {
    if (!window.confirm('Remove this intern and all their tasks?')) return;
    try {
      await api.delete(`/interns/${id}`);
      loadInterns();
      loadTasks(selectedIntern);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove intern');
    }
  };

  const handleAssignTask = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/tasks', newTask);
      setNewTask({ title: '', description: '', assignedTo: '', deadline: '' });
      loadTasks(selectedIntern);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to assign task');
    }
  };

  const handleFeedback = async (taskId, feedback) => {
    try {
      await api.put(`/tasks/${taskId}`, { feedback });
      loadTasks(selectedIntern);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save feedback');
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${taskId}`);
      loadTasks(selectedIntern);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete task');
    }
  };

  const filterByIntern = (id) => {
    setSelectedIntern(id);
    loadTasks(id);
  };

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>Admin Dashboard</h1>
        <div>
          <span className="welcome-text">Hi, {user?.name}</span>
          <button className="btn-secondary" onClick={logout}>Log out</button>
        </div>
      </header>

      {error && <div className="error-banner">{error}</div>}

      <div className="grid-2col">
        {/* Intern management */}
        <section className="card">
          <h2>Interns ({interns.length})</h2>
          <form onSubmit={handleAddIntern} className="inline-form">
            <input
              placeholder="Name"
              value={newIntern.name}
              onChange={(e) => setNewIntern({ ...newIntern, name: e.target.value })}
              required
            />
            <input
              placeholder="Email"
              type="email"
              value={newIntern.email}
              onChange={(e) => setNewIntern({ ...newIntern, email: e.target.value })}
              required
            />
            <input
              placeholder="Temp password"
              type="password"
              minLength={6}
              value={newIntern.password}
              onChange={(e) => setNewIntern({ ...newIntern, password: e.target.value })}
              required
            />
            <input
              placeholder="Department"
              value={newIntern.department}
              onChange={(e) => setNewIntern({ ...newIntern, department: e.target.value })}
            />
            <button type="submit" className="btn-primary">Onboard intern</button>
          </form>

          <ul className="list">
            <li
              className={`list-item ${selectedIntern === null ? 'active' : ''}`}
              onClick={() => filterByIntern(null)}
            >
              All tasks
            </li>
            {interns.map((intern) => (
              <li
                key={intern._id}
                className={`list-item ${selectedIntern === intern._id ? 'active' : ''}`}
              >
                <div onClick={() => filterByIntern(intern._id)} className="list-item-main">
                  <strong>{intern.name}</strong> · {intern.department}
                  <div className="muted">{intern.email}</div>
                  <div className="progress-bar-track">
                    <div
                      className="progress-bar-fill"
                      style={{ width: `${intern.taskStats?.avgProgress || 0}%` }}
                    />
                  </div>
                  <span className="muted">
                    {intern.taskStats?.completed || 0}/{intern.taskStats?.total || 0} tasks complete
                  </span>
                </div>
                <button className="btn-danger-small" onClick={() => handleRemoveIntern(intern._id)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </section>

        {/* Task management */}
        <section className="card">
          <h2>Tasks</h2>
          <form onSubmit={handleAssignTask} className="inline-form">
            <input
              placeholder="Task title"
              value={newTask.title}
              onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
              required
            />
            <textarea
              placeholder="Description"
              value={newTask.description}
              onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
            />
            <select
              value={newTask.assignedTo}
              onChange={(e) => setNewTask({ ...newTask, assignedTo: e.target.value })}
              required
            >
              <option value="">Assign to intern…</option>
              {interns.map((intern) => (
                <option key={intern._id} value={intern._id}>{intern.name}</option>
              ))}
            </select>
            <input
              type="date"
              value={newTask.deadline}
              onChange={(e) => setNewTask({ ...newTask, deadline: e.target.value })}
            />
            <button type="submit" className="btn-primary">Assign task</button>
          </form>

          <ul className="list">
            {tasks.map((task) => (
              <TaskAdminRow
                key={task._id}
                task={task}
                onFeedback={handleFeedback}
                onDelete={handleDeleteTask}
              />
            ))}
            {tasks.length === 0 && <li className="muted">No tasks yet.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}

function TaskAdminRow({ task, onFeedback, onDelete }) {
  const [feedback, setFeedback] = useState(task.feedback || '');

  return (
    <li className="list-item task-item">
      <div className="list-item-main">
        <strong>{task.title}</strong>{' '}
        <span className={`badge badge-${task.status}`}>{task.status}</span>
        <div className="muted">Assigned to: {task.assignedTo?.name}</div>
        {task.deadline && (
          <div className="muted">Deadline: {new Date(task.deadline).toLocaleDateString()}</div>
        )}
        <div className="progress-bar-track">
          <div className="progress-bar-fill" style={{ width: `${task.progress}%` }} />
        </div>
        <span className="muted">{task.progress}% complete</span>

        {(task.submissionText || task.submissionLink) && (
          <div className="submission-box">
            {task.submissionText && <p>{task.submissionText}</p>}
            {task.submissionLink && (
              <a href={task.submissionLink} target="_blank" rel="noreferrer">
                View submission link
              </a>
            )}
          </div>
        )}

        <div className="feedback-row">
          <input
            placeholder="Leave feedback…"
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
          />
          <button className="btn-secondary" onClick={() => onFeedback(task._id, feedback)}>
            Save feedback
          </button>
        </div>
      </div>
      <button className="btn-danger-small" onClick={() => onDelete(task._id)}>Delete</button>
    </li>
  );
}

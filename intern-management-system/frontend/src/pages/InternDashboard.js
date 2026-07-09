import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function InternDashboard() {
  const { user, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState('');

  const loadTasks = async () => {
    try {
      const { data } = await api.get('/tasks');
      setTasks(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tasks');
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const overallProgress = totalTasks
    ? Math.round(tasks.reduce((sum, t) => sum + t.progress, 0) / totalTasks)
    : 0;

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>My Dashboard</h1>
        <div>
          <span className="welcome-text">Hi, {user?.name}</span>
          <button className="btn-secondary" onClick={logout}>Log out</button>
        </div>
      </header>

      {error && <div className="error-banner">{error}</div>}

      <div className="summary-row">
        <div className="summary-card">
          <span className="summary-number">{totalTasks}</span>
          <span className="muted">Total tasks</span>
        </div>
        <div className="summary-card">
          <span className="summary-number">{completedTasks}</span>
          <span className="muted">Completed</span>
        </div>
        <div className="summary-card">
          <span className="summary-number">{overallProgress}%</span>
          <span className="muted">Overall progress</span>
        </div>
      </div>

      <section className="card">
        <h2>My tasks</h2>
        <ul className="list">
          {tasks.map((task) => (
            <TaskInternRow key={task._id} task={task} onUpdated={loadTasks} />
          ))}
          {tasks.length === 0 && <li className="muted">No tasks assigned yet.</li>}
        </ul>
      </section>
    </div>
  );
}

function TaskInternRow({ task, onUpdated }) {
  const [progress, setProgress] = useState(task.progress);
  const [submissionText, setSubmissionText] = useState(task.submissionText || '');
  const [submissionLink, setSubmissionLink] = useState(task.submissionLink || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/tasks/${task._id}`, {
        progress: Number(progress),
        submissionText,
        submissionLink,
        status: Number(progress) === 100 ? 'completed' : Number(progress) > 0 ? 'in-progress' : 'pending',
      });
      onUpdated();
    } finally {
      setSaving(false);
    }
  };

  return (
    <li className="list-item task-item">
      <div className="list-item-main">
        <strong>{task.title}</strong>{' '}
        <span className={`badge badge-${task.status}`}>{task.status}</span>
        {task.description && <p className="muted">{task.description}</p>}
        {task.deadline && (
          <div className="muted">Deadline: {new Date(task.deadline).toLocaleDateString()}</div>
        )}
        {task.feedback && (
          <div className="feedback-box">
            <strong>Admin feedback:</strong> {task.feedback}
          </div>
        )}

        <label className="small-label">
          Progress: {progress}%
          <input
            type="range"
            min="0"
            max="100"
            value={progress}
            onChange={(e) => setProgress(e.target.value)}
          />
        </label>

        <div className="submission-form">
          <textarea
            placeholder="Describe what you've done…"
            value={submissionText}
            onChange={(e) => setSubmissionText(e.target.value)}
          />
          <input
            placeholder="Link to your work (GitHub, Drive, etc.)"
            value={submissionLink}
            onChange={(e) => setSubmissionLink(e.target.value)}
          />
          <button className="btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save update'}
          </button>
        </div>
      </div>
    </li>
  );
}

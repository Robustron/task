import { useState, useEffect } from 'react';
import { supabase } from './lib/supabase';
import { Terminal, Users, CheckSquare, Plus, Check, Clock, UserPlus } from 'lucide-react';
import { format } from 'date-fns';
import './App.css';

function App() {
  const [people, setPeople] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPersonId, setSelectedPersonId] = useState(null);
  
  const [newPersonName, setNewPersonName] = useState('');
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', description: '', person_id: '' });
  
  const [dbError, setDbError] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    setDbError(null);
    try {
      // Fetch People
      const { data: peopleData, error: peopleError } = await supabase
        .from('people')
        .select('*')
        .order('created_at', { ascending: true });
        
      if (peopleError) throw peopleError;
      
      // Fetch Tasks
      const { data: tasksData, error: tasksError } = await supabase
        .from('tasks')
        .select('*')
        .order('created_at', { ascending: false });
        
      if (tasksError) throw tasksError;

      setPeople(peopleData || []);
      setTasks(tasksData || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      setDbError(error.message || 'Make sure you have connected your Supabase project in .env');
    } finally {
      setLoading(false);
    }
  }

  async function handleAddPerson(e) {
    e.preventDefault();
    if (!newPersonName.trim()) return;
    
    try {
      const { data, error } = await supabase
        .from('people')
        .insert([{ name: newPersonName }])
        .select();
        
      if (error) throw error;
      if (data) {
        setPeople([...people, data[0]]);
        setNewPersonName('');
      }
    } catch (error) {
      alert('Error adding person: ' + error.message);
    }
  }

  async function handleAddTask(e) {
    e.preventDefault();
    if (!newTask.title.trim() || !newTask.person_id) return;
    
    try {
      const { data, error } = await supabase
        .from('tasks')
        .insert([{ 
          title: newTask.title, 
          description: newTask.description,
          person_id: newTask.person_id,
          status: 'pending'
        }])
        .select();
        
      if (error) throw error;
      if (data) {
        setTasks([data[0], ...tasks]);
        setIsAddingTask(false);
        setNewTask({ title: '', description: '', person_id: '' });
      }
    } catch (error) {
      alert('Error adding task: ' + error.message);
    }
  }

  async function toggleTaskStatus(task) {
    const newStatus = task.status === 'completed' ? 'pending' : 'completed';
    const completedAt = newStatus === 'completed' ? new Date().toISOString() : null;
    
    // Optimistic UI update
    setTasks(tasks.map(t => t.id === task.id ? { ...t, status: newStatus, completed_at: completedAt } : t));
    
    try {
      const { error } = await supabase
        .from('tasks')
        .update({ status: newStatus, completed_at: completedAt })
        .eq('id', task.id);
        
      if (error) throw error;
    } catch (error) {
      alert('Error updating task: ' + error.message);
      // Revert on error
      fetchData();
    }
  }

  const filteredTasks = selectedPersonId 
    ? tasks.filter(t => t.person_id === selectedPersonId)
    : tasks;

  const pendingTasks = filteredTasks.filter(t => t.status === 'pending');
  const completedTasks = filteredTasks.filter(t => t.status === 'completed');

  return (
    <div className="app-container">
      {/* SIDEBAR: Coding Vibe */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <Terminal size={24} color="var(--text-code-accent)" />
          <h1>TaskManager</h1>
        </div>
        
        <div className="section-title">
          <Users size={16} /> Team Members
        </div>
        
        <div className="people-list">
          <div 
            className={`person-item ${selectedPersonId === null ? 'active' : ''}`}
            onClick={() => setSelectedPersonId(null)}
          >
            <div className="avatar">#</div>
            <span>All Members</span>
          </div>
          
          {people.map(person => (
            <div 
              key={person.id} 
              className={`person-item ${selectedPersonId === person.id ? 'active' : ''}`}
              onClick={() => setSelectedPersonId(person.id)}
            >
              <div className="avatar">{person.name.charAt(0).toUpperCase()}</div>
              <span>{person.name}</span>
            </div>
          ))}
        </div>
        
        <form onSubmit={handleAddPerson} className="add-person-form">
          <div className="section-title">
            <UserPlus size={16} /> Add Person
          </div>
          <div className="add-input-wrapper">
            <input 
              type="text" 
              className="input-code" 
              placeholder="name..." 
              value={newPersonName}
              onChange={(e) => setNewPersonName(e.target.value)}
            />
            <button type="submit" className="btn-icon">
              <Plus size={18} />
            </button>
          </div>
        </form>
      </aside>

      {/* MAIN CONTENT: GoodNotes / Books Vibe for tasks */}
      <main className="main-content">
        <div className="topbar">
          <div className="breadcrumbs">
            <span>~</span> / tasks / {selectedPersonId ? people.find(p => p.id === selectedPersonId)?.name : 'all'}
          </div>
          <div style={{marginLeft: 'auto'}}>
            <button className="btn-primary" onClick={() => setIsAddingTask(true)}>
              <Plus size={18} /> New Note (Task)
            </button>
          </div>
        </div>

        <div className="board-area">
          {dbError ? (
            <div className="notebook-bg task-card" style={{gridColumn: '1 / -1', borderLeft: '4px solid #e53e3e'}}>
              <h3 style={{color: '#e53e3e', marginBottom: '0.5rem'}}>Database Connection Error</h3>
              <p className="task-desc">{dbError}</p>
              <p className="task-desc" style={{marginTop: '1rem'}}>
                Please configure your <code style={{background: '#e2e8f0', padding: '2px 4px', borderRadius: '4px'}}>.env</code> file with <strong>VITE_SUPABASE_URL</strong> and <strong>VITE_SUPABASE_ANON_KEY</strong>, and ensure you've run the SQL schema to create the tables.
              </p>
            </div>
          ) : loading ? (
            <div style={{color: 'var(--text-code-muted)'}}>Loading data...</div>
          ) : (
            <>
              {/* Add Task Form Card */}
              {isAddingTask && (
                <div className="task-card notebook-bg">
                  <div className="task-header">
                    <div className="task-title" style={{color: 'var(--text-code-keyword)'}}>Write new task...</div>
                  </div>
                  <form className="task-form" onSubmit={handleAddTask}>
                    <input 
                      type="text" 
                      className="task-input" 
                      placeholder="Task Title" 
                      value={newTask.title}
                      onChange={e => setNewTask({...newTask, title: e.target.value})}
                      autoFocus
                      required
                    />
                    <textarea 
                      className="task-textarea" 
                      placeholder="Task details or notes..."
                      value={newTask.description}
                      onChange={e => setNewTask({...newTask, description: e.target.value})}
                    />
                    <select 
                      className="task-select"
                      value={newTask.person_id}
                      onChange={e => setNewTask({...newTask, person_id: e.target.value})}
                      required
                    >
                      <option value="" disabled>Assign to...</option>
                      {people.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                    <div className="form-actions">
                      <button type="button" className="btn-note" style={{background: 'transparent', color: 'var(--note-text)'}} onClick={() => setIsAddingTask(false)}>Cancel</button>
                      <button type="submit" className="btn-note" style={{background: 'var(--text-code-keyword)', color: 'var(--bg-dark)'}}>Save Task</button>
                    </div>
                  </form>
                </div>
              )}

              {/* Pending Tasks Column */}
              <div className="task-list-column">
                <div className="section-title" style={{color: 'var(--text-code-accent)'}}>
                  <Clock size={16} /> Pending ({pendingTasks.length})
                </div>
                {pendingTasks.length === 0 && !isAddingTask && (
                  <div style={{color: 'var(--text-code-muted)', fontStyle: 'italic', fontSize: '0.9rem'}}>No pending tasks.</div>
                )}
                {pendingTasks.map(task => (
                  <div key={task.id} className="task-card notebook-bg">
                    <div className="task-header">
                      <div className="task-title">{task.title}</div>
                      <div className="checkbox-wrapper" onClick={() => toggleTaskStatus(task)}>
                        <div className="checkbox"></div>
                      </div>
                    </div>
                    {task.description && <div className="task-desc">{task.description}</div>}
                    <div className="task-meta">
                      <span>Assigned: {people.find(p => p.id === task.person_id)?.name || 'Unknown'}</span>
                      <span>{format(new Date(task.created_at), 'MMM d, yyyy')}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Completed Tasks Column */}
              <div className="task-list-column">
                <div className="section-title" style={{color: 'var(--text-code-string)'}}>
                  <CheckSquare size={16} /> Completed ({completedTasks.length})
                </div>
                {completedTasks.length === 0 && (
                  <div style={{color: 'var(--text-code-muted)', fontStyle: 'italic', fontSize: '0.9rem'}}>No completed tasks yet.</div>
                )}
                {completedTasks.map(task => (
                  <div key={task.id} className="task-card notebook-bg completed">
                    <div className="task-header">
                      <div className="task-title">{task.title}</div>
                      <div className="checkbox-wrapper" onClick={() => toggleTaskStatus(task)}>
                        <div className="checkbox">
                          <Check size={14} strokeWidth={3} />
                        </div>
                      </div>
                    </div>
                    {task.description && <div className="task-desc">{task.description}</div>}
                    <div className="task-meta">
                      <span>Completed by {people.find(p => p.id === task.person_id)?.name || 'Unknown'}</span>
                      <span>{task.completed_at ? format(new Date(task.completed_at), 'MMM d, yyyy') : ''}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;

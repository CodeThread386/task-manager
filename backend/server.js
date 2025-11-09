// server.js - Complete Express Backend with ES Modules
import express from 'express';
import cors from 'cors';
import fetch from 'node-fetch';

const app = express();

// ============ MIDDLEWARE ============
// Parse JSON bodies
app.use(express.json());

// Enable CORS for frontend
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));

// Custom logging middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// ============ IN-MEMORY DATABASE ============
let tasks = [
  { id: 1, title: 'Learn Express', completed: false, priority: 'high' },
  { id: 2, title: 'Build REST API', completed: false, priority: 'medium' },
  { id: 3, title: 'Master Next.js', completed: false, priority: 'high' }
];

let nextId = 4;

// ============ VALIDATION MIDDLEWARE ============
const validateTask = (req, res, next) => {
  const { title, priority } = req.body;
  
  if (!title || title.trim().length === 0) {
    return res.status(400).json({ error: 'Title is required' });
  }
  
  if (priority && !['low', 'medium', 'high'].includes(priority)) {
    return res.status(400).json({ error: 'Invalid priority level' });
  }
  
  next();
};

// Simple auth middleware (demo purposes)
const authMiddleware = (req, res, next) => {
  const token = req.headers['authorization'];
  
  if (!token || token !== 'Bearer demo-token-123') {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  next();
};

// ============ REST API ENDPOINTS ============

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// GET all tasks
app.get('/api/tasks', (req, res) => {
  // Query parameters for filtering
  const { completed, priority } = req.query;
  
  let filteredTasks = tasks;
  
  if (completed !== undefined) {
    filteredTasks = filteredTasks.filter(t => 
      t.completed === (completed === 'true')
    );
  }
  
  if (priority) {
    filteredTasks = filteredTasks.filter(t => t.priority === priority);
  }
  
  res.json({ 
    tasks: filteredTasks,
    count: filteredTasks.length 
  });
});

// GET single task
app.get('/api/tasks/:id', (req, res) => {
  const task = tasks.find(t => t.id === parseInt(req.params.id));
  
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }
  
  res.json(task);
});

// POST create task (with validation and auth)
app.post('/api/tasks', authMiddleware, validateTask, (req, res) => {
  const { title, priority = 'medium' } = req.body;
  
  const newTask = {
    id: nextId++,
    title: title.trim(),
    completed: false,
    priority
  };
  
  tasks.push(newTask);
  
  res.status(201).json(newTask);
});

// PUT update task
app.put('/api/tasks/:id', authMiddleware, (req, res) => {
  const taskId = parseInt(req.params.id);
  const taskIndex = tasks.findIndex(t => t.id === taskId);
  
  if (taskIndex === -1) {
    return res.status(404).json({ error: 'Task not found' });
  }
  
  // Update only provided fields
  tasks[taskIndex] = {
    ...tasks[taskIndex],
    ...req.body,
    id: taskId // Prevent ID from being changed
  };
  
  res.json(tasks[taskIndex]);
});

// DELETE task
app.delete('/api/tasks/:id', authMiddleware, (req, res) => {
  const taskId = parseInt(req.params.id);
  const taskIndex = tasks.findIndex(t => t.id === taskId);
  
  if (taskIndex === -1) {
    return res.status(404).json({ error: 'Task not found' });
  }
  
  tasks.splice(taskIndex, 1);
  
  res.json({ message: 'Task deleted successfully' });
});

// ============ EXTERNAL API INTEGRATION ============
// Fetch random quote (demonstrates external API calls)
app.get('/api/quote', async (req, res) => {
  try {
    const response = await fetch('https://api.quotable.io/random');
    
    if (!response.ok) {
      throw new Error('Failed to fetch quote');
    }
    
    const data = await response.json();
    
    res.json({
      quote: data.content,
      author: data.author
    });
  } catch (error) {
    console.error('Error fetching quote:', error);
    res.status(500).json({ 
      error: 'Failed to fetch quote',
      message: error.message 
    });
  }
});

// Search tasks
app.get('/api/tasks/search', (req, res) => {
  const term = req.query.term?.toLowerCase() || '';
  
  const results = tasks.filter(t => 
    t.title.toLowerCase().includes(term)
  );
  
  res.json({ tasks: results, count: results.length });
});

// Get statistics
app.get('/api/stats', (req, res) => {
  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const highPriority = tasks.filter(t => t.priority === 'high').length;
  
  res.json({
    total,
    completed,
    pending: total - completed,
    highPriority
  });
});

// ============ ERROR HANDLING MIDDLEWARE ============
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: err.message 
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ============ START SERVER ============
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Express server running on http://localhost:${PORT}`);
  console.log(`📝 API endpoints:`);
  console.log(`   GET    /api/tasks`);
  console.log(`   POST   /api/tasks`);
  console.log(`   PUT    /api/tasks/:id`);
  console.log(`   DELETE /api/tasks/:id`);
  console.log(`   GET    /api/quote`);
  console.log(`   GET    /api/stats`);
  console.log(`   GET    /api/tasks/search?term=...`);
});

// Export for testing
export default app;
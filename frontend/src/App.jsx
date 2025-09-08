import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_BASE_URL = 'http://localhost:8000/api';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [newTask, setNewTask] = useState({ title: '', description: '' });
  const [loginData, setLoginData] = useState({ username: '', password: '' });
  const [registerData, setRegisterData] = useState({ username: '', password: '' });
  const [showRegister, setShowRegister] = useState(false);
  const [filter, setFilter] = useState('all');

  // Настройка axios для автоматического добавления токена
  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setIsAuthenticated(true);
      fetchUser();
    }
  }, []);

  const fetchUser = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/auth/user/`);
      setUser(response.data);
    } catch (error) {
      console.error('Ошибка получения пользователя:', error);
    }
  };

  const fetchTasks = async () => {
    try {
      const params = filter !== 'all' ? { status: filter } : {};
      const response = await axios.get(`${API_BASE_URL}/tasks/`, { params });
      setTasks(response.data);
    } catch (error) {
      console.error('Ошибка получения задач:', error);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchTasks();
    }
  }, [isAuthenticated, filter]);

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API_BASE_URL}/auth/token/`, {
        username: loginData.username,
        password: loginData.password,
      });
      
      const { access, refresh } = response.data;
      localStorage.setItem('access_token', access);
      localStorage.setItem('refresh_token', refresh);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access}`;
      
      setIsAuthenticated(true);
      setLoginData({ username: '', password: '' });
    } catch (error) {
      alert('Ошибка входа: ' + (error.response?.data?.detail || error.message));
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_BASE_URL}/auth/register/`, registerData);
      alert('Регистрация успешна! Теперь войдите в систему.');
      setRegisterData({ username: '', password: '' });
      setShowRegister(false);
    } catch (error) {
      alert('Ошибка регистрации: ' + (error.response?.data?.username?.[0] || error.message));
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    delete axios.defaults.headers.common['Authorization'];
    setIsAuthenticated(false);
    setUser(null);
    setTasks([]);
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_BASE_URL}/tasks/`, newTask);
      setNewTask({ title: '', description: '' });
      fetchTasks();
    } catch (error) {
      alert('Ошибка создания задачи: ' + (error.response?.data?.detail || error.message));
    }
  };

  const handleCompleteTask = async (taskId) => {
    try {
      await axios.post(`${API_BASE_URL}/tasks/${taskId}/complete/`);
      fetchTasks();
    } catch (error) {
      alert('Ошибка завершения задачи: ' + (error.response?.data?.detail || error.message));
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await axios.delete(`${API_BASE_URL}/tasks/${taskId}/`);
      fetchTasks();
    } catch (error) {
      alert('Ошибка удаления задачи: ' + (error.response?.data?.detail || error.message));
    }
  };

  const getStatusText = (status) => {
    const statusMap = {
      'new': 'Новая',
      'in_progress': 'В работе',
      'done': 'Завершена'
    };
    return statusMap[status] || status;
  };

  const getStatusClass = (status) => {
    const classMap = {
      'new': 'status-new',
      'in_progress': 'status-in-progress',
      'done': 'status-done'
    };
    return classMap[status] || '';
  };

  if (!isAuthenticated) {
    return (
      <div className="auth-container">
        <h1>Система управления задачами</h1>
        {!showRegister ? (
          <div className="auth-form">
            <h2>Вход</h2>
            <form onSubmit={handleLogin}>
              <input
                type="text"
                placeholder="Имя пользователя"
                value={loginData.username}
                onChange={(e) => setLoginData({...loginData, username: e.target.value})}
                required
              />
              <input
                type="password"
                placeholder="Пароль"
                value={loginData.password}
                onChange={(e) => setLoginData({...loginData, password: e.target.value})}
                required
              />
              <button type="submit">Войти</button>
            </form>
            <p>
              Нет аккаунта? 
              <button onClick={() => setShowRegister(true)} className="link-button">
                Зарегистрироваться
              </button>
            </p>
          </div>
        ) : (
          <div className="auth-form">
            <h2>Регистрация</h2>
            <form onSubmit={handleRegister}>
              <input
                type="text"
                placeholder="Имя пользователя"
                value={registerData.username}
                onChange={(e) => setRegisterData({...registerData, username: e.target.value})}
                required
              />
              <input
                type="password"
                placeholder="Пароль"
                value={registerData.password}
                onChange={(e) => setRegisterData({...registerData, password: e.target.value})}
                required
              />
              <button type="submit">Зарегистрироваться</button>
            </form>
            <p>
              Уже есть аккаунт? 
              <button onClick={() => setShowRegister(false)} className="link-button">
                Войти
              </button>
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Мои задачи</h1>
        <div className="user-info">
          <span>Привет, {user?.username}!</span>
          <button onClick={handleLogout} className="logout-btn">Выйти</button>
        </div>
      </header>

      <div className="task-filters">
        <button 
          className={filter === 'all' ? 'active' : ''} 
          onClick={() => setFilter('all')}
        >
          Все
        </button>
        <button 
          className={filter === 'new' ? 'active' : ''} 
          onClick={() => setFilter('new')}
        >
          Новые
        </button>
        <button 
          className={filter === 'in_progress' ? 'active' : ''} 
          onClick={() => setFilter('in_progress')}
        >
          В работе
        </button>
        <button 
          className={filter === 'done' ? 'active' : ''} 
          onClick={() => setFilter('done')}
        >
          Завершенные
        </button>
      </div>

      <div className="task-form">
        <h3>Добавить новую задачу</h3>
        <form onSubmit={handleCreateTask}>
          <input
            type="text"
            placeholder="Название задачи"
            value={newTask.title}
            onChange={(e) => setNewTask({...newTask, title: e.target.value})}
            required
          />
          <textarea
            placeholder="Описание задачи"
            value={newTask.description}
            onChange={(e) => setNewTask({...newTask, description: e.target.value})}
          />
          <button type="submit">Добавить задачу</button>
        </form>
      </div>

      <div className="tasks-list">
        <h3>Список задач ({tasks.length})</h3>
        {tasks.length === 0 ? (
          <p>Задач пока нет</p>
        ) : (
          <div className="tasks">
            {tasks.map(task => (
              <div key={task.id} className="task-card">
                <div className="task-header">
                  <h4>{task.title}</h4>
                  <span className={`status ${getStatusClass(task.status)}`}>
                    {getStatusText(task.status)}
                  </span>
                </div>
                {task.description && (
                  <p className="task-description">{task.description}</p>
                )}
                <div className="task-footer">
                  <span className="task-date">
                    {new Date(task.created_at).toLocaleDateString('ru-RU')}
                  </span>
                  <div className="task-actions">
                    {task.status !== 'done' && (
                      <button 
                        onClick={() => handleCompleteTask(task.id)}
                        className="complete-btn"
                      >
                        Завершить
                      </button>
                    )}
                    <button 
                      onClick={() => handleDeleteTask(task.id)}
                      className="delete-btn"
                    >
                      Удалить
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
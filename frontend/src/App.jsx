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
  const [editingTask, setEditingTask] = useState(null);
  const [editTask, setEditTask] = useState({ title: '', description: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loginErrors, setLoginErrors] = useState({ username: '', password: '', general: '' });
  const [registerErrors, setRegisterErrors] = useState({ username: '', password: '', general: '' });

  // Функции для показа уведомлений
  const showError = (message) => {
    setError('');
    setTimeout(() => {
      setError(message);
      setTimeout(() => setError(''), 5000);
    }, 100);
  };

  const showSuccess = (message) => {
    setSuccess('');
    setTimeout(() => {
      setSuccess(message);
      setTimeout(() => setSuccess(''), 3000);
    }, 100);
  };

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
    // Очищаем предыдущие ошибки
    setLoginErrors({ username: '', password: '', general: '' });
    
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
      await fetchUser();
      showSuccess('Успешный вход в систему!');
    } catch (error) {
      console.error('Login error:', error);
      
      if (error.response?.status === 401) {
        setLoginErrors({ username: '', password: '', general: 'Неверное имя пользователя или пароль' });
      } else if (error.response?.data?.username) {
        setLoginErrors({ username: error.response.data.username[0], password: '', general: '' });
      } else if (error.response?.data?.password) {
        setLoginErrors({ username: '', password: error.response.data.password[0], general: '' });
      } else if (error.response?.data?.non_field_errors) {
        setLoginErrors({ username: '', password: '', general: error.response.data.non_field_errors[0] });
      } else if (error.code === 'NETWORK_ERROR' || !error.response) {
        setLoginErrors({ username: '', password: '', general: 'Ошибка сети. Проверьте подключение к интернету' });
      } else {
        setLoginErrors({ username: '', password: '', general: error.message || 'Неизвестная ошибка' });
      }
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    // Очищаем предыдущие ошибки
    setRegisterErrors({ username: '', password: '', general: '' });
    
    try {
      await axios.post(`${API_BASE_URL}/auth/register/`, registerData);
      showSuccess('Регистрация успешна! Теперь войдите в систему.');
      setRegisterData({ username: '', password: '' });
      setShowRegister(false);
    } catch (error) {
      console.error('Register error:', error);
      
      if (error.response?.data?.username) {
        setRegisterErrors({ username: error.response.data.username[0], password: '', general: '' });
      } else if (error.response?.data?.password) {
        setRegisterErrors({ username: '', password: error.response.data.password[0], general: '' });
      } else if (error.response?.data?.non_field_errors) {
        setRegisterErrors({ username: '', password: '', general: error.response.data.non_field_errors[0] });
      } else if (error.code === 'NETWORK_ERROR' || !error.response) {
        setRegisterErrors({ username: '', password: '', general: 'Ошибка сети. Проверьте подключение к интернету' });
      } else {
        setRegisterErrors({ username: '', password: '', general: error.message || 'Неизвестная ошибка' });
      }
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
      showSuccess('Задача успешно создана!');
    } catch (error) {
      showError('Ошибка создания задачи: ' + (error.response?.data?.detail || error.message));
    }
  };

  const handleStartTask = async (taskId) => {
    try {
      await axios.post(`${API_BASE_URL}/tasks/${taskId}/start/`);
      fetchTasks();
      showSuccess('Задача начата!');
    } catch (error) {
      showError('Ошибка начала задачи: ' + (error.response?.data?.detail || error.message));
    }
  };

  const handleCompleteTask = async (taskId) => {
    try {
      await axios.post(`${API_BASE_URL}/tasks/${taskId}/complete/`);
      fetchTasks();
      showSuccess('Задача завершена!');
    } catch (error) {
      showError('Ошибка завершения задачи: ' + (error.response?.data?.detail || error.message));
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await axios.delete(`${API_BASE_URL}/tasks/${taskId}/`);
      fetchTasks();
      showSuccess('Задача удалена!');
    } catch (error) {
      showError('Ошибка удаления задачи: ' + (error.response?.data?.detail || error.message));
    }
  };

  const handleEditTask = (task) => {
    setEditingTask(task.id);
    setEditTask({ title: task.title, description: task.description });
  };

  const handleUpdateTask = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`${API_BASE_URL}/tasks/${editingTask}/`, editTask);
      setEditingTask(null);
      setEditTask({ title: '', description: '' });
      fetchTasks();
      showSuccess('Задача обновлена!');
    } catch (error) {
      showError('Ошибка обновления задачи: ' + (error.response?.data?.detail || error.message));
    }
  };

  const handleCancelEdit = () => {
    setEditingTask(null);
    setEditTask({ title: '', description: '' });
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
              <div className="input-group">
                <input
                  type="text"
                  placeholder="Имя пользователя"
                  value={loginData.username}
                  onChange={(e) => setLoginData({...loginData, username: e.target.value})}
                  className={loginErrors.username ? 'error' : ''}
                  required
                />
                {loginErrors.username && (
                  <div className="field-error">{loginErrors.username}</div>
                )}
              </div>
              <div className="input-group">
                <input
                  type="password"
                  placeholder="Пароль"
                  value={loginData.password}
                  onChange={(e) => setLoginData({...loginData, password: e.target.value})}
                  className={loginErrors.password ? 'error' : ''}
                  required
                />
                {loginErrors.password && (
                  <div className="field-error">{loginErrors.password}</div>
                )}
              </div>
              {loginErrors.general && (
                <div className="general-error">{loginErrors.general}</div>
              )}
              <button type="submit">Войти</button>
            </form>
            <p>
              Нет аккаунта? 
              <button onClick={() => {
                setShowRegister(true);
                setLoginErrors({ username: '', password: '', general: '' });
              }} className="link-button">
                Зарегистрироваться
              </button>
            </p>
          </div>
        ) : (
          <div className="auth-form">
            <h2>Регистрация</h2>
            <form onSubmit={handleRegister}>
              <div className="input-group">
                <input
                  type="text"
                  placeholder="Имя пользователя"
                  value={registerData.username}
                  onChange={(e) => setRegisterData({...registerData, username: e.target.value})}
                  className={registerErrors.username ? 'error' : ''}
                  required
                />
                {registerErrors.username && (
                  <div className="field-error">{registerErrors.username}</div>
                )}
              </div>
              <div className="input-group">
                <input
                  type="password"
                  placeholder="Пароль"
                  value={registerData.password}
                  onChange={(e) => setRegisterData({...registerData, password: e.target.value})}
                  className={registerErrors.password ? 'error' : ''}
                  required
                />
                {registerErrors.password && (
                  <div className="field-error">{registerErrors.password}</div>
                )}
              </div>
              {registerErrors.general && (
                <div className="general-error">{registerErrors.general}</div>
              )}
              <button type="submit">Зарегистрироваться</button>
            </form>
            <p>
              Уже есть аккаунт? 
              <button onClick={() => {
                setShowRegister(false);
                setRegisterErrors({ username: '', password: '', general: '' });
              }} className="link-button">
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
      {error && (
        <div className="notification error">
          <span>{error}</span>
          <button onClick={() => setError('')} className="close-btn">&times;</button>
        </div>
      )}
      {success && (
        <div className="notification success">
          <span>{success}</span>
          <button onClick={() => setSuccess('')} className="close-btn">&times;</button>
        </div>
      )}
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
            placeholder="Название задачи (максимум 100 символов)"
            value={newTask.title}
            onChange={(e) => setNewTask({...newTask, title: e.target.value})}
            maxLength={100}
            required
          />
          {newTask.title.length > 80 && (
            <div className="char-count warning">
              Осталось символов: {100 - newTask.title.length}
            </div>
          )}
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
                {editingTask === task.id ? (
                  <form onSubmit={handleUpdateTask} className="edit-form">
                    <input
                      type="text"
                      placeholder="Название задачи (максимум 100 символов)"
                      value={editTask.title}
                      onChange={(e) => setEditTask({...editTask, title: e.target.value})}
                      maxLength={100}
                      required
                    />
                    {editTask.title.length > 80 && (
                      <div className="char-count warning">
                        Осталось символов: {100 - editTask.title.length}
                      </div>
                    )}
                    <textarea
                      placeholder="Описание задачи"
                      value={editTask.description}
                      onChange={(e) => setEditTask({...editTask, description: e.target.value})}
                    />
                    <div className="edit-actions">
                      <button type="submit" className="save-btn">Сохранить</button>
                      <button type="button" onClick={handleCancelEdit} className="cancel-btn">Отмена</button>
                    </div>
                  </form>
                ) : (
                  <>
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
                        {task.status === 'new' && (
                          <>
                            <button 
                              onClick={() => handleStartTask(task.id)}
                              className="start-btn"
                            >
                              Начать
                            </button>
                            <button 
                              onClick={() => handleEditTask(task)}
                              className="edit-btn"
                            >
                              Редактировать
                            </button>
                          </>
                        )}
                        {task.status === 'in_progress' && (
                          <>
                            <button 
                              onClick={() => handleCompleteTask(task.id)}
                              className="complete-btn"
                            >
                              Завершить
                            </button>
                            <button 
                              onClick={() => handleEditTask(task)}
                              className="edit-btn"
                            >
                              Редактировать
                            </button>
                          </>
                        )}
                        <button 
                          onClick={() => handleDeleteTask(task.id)}
                          className="delete-btn"
                        >
                          Удалить
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
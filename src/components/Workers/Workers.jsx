import React, { useState, useEffect } from 'react';
import { supabase } from '../../base/supabaseClient';
import { MdClose, MdDelete, MdPersonAdd, MdKey } from 'react-icons/md';
import { FaUsers } from "react-icons/fa";
import './Workers.css';

const Workers = ({ restaurantId }) => {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("waiter");
  const [error, setError] = useState("");
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [selectedWorker, setSelectedWorker] = useState(null);
  const [generatedCode, setGeneratedCode] = useState("");

  useEffect(() => {
    if (restaurantId) fetchWorkers();
  }, [restaurantId]);

  const fetchWorkers = async () => {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .eq('restaurant_id', restaurantId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setWorkers(data || []);
    } catch (error) {
      console.error('Ошибка загрузки:', error);
    } finally {
      setLoading(false);
    }
  };

  const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const addWorker = async (e) => {
    e.preventDefault();
    setError("");

    if (!inviteName) {
      setError("Введите имя сотрудника");
      return;
    }

    if (!inviteEmail) {
      setError("Введите email сотрудника");
      return;
    }

    if (!isValidEmail(inviteEmail)) {
      setError("Введите корректный email");
      return;
    }

    try {
      // Вставляем без access_code - триггер сам сгенерирует!
      const { data, error: insertError } = await supabase
        .from('employees')
        .insert({
          restaurant_id: restaurantId,
          full_name: inviteName,
          email: inviteEmail,
          role: inviteRole
        })
        .select()
        .single();

      if (insertError) throw insertError;

      // Показываем сгенерированный код
      setSelectedWorker({ full_name: inviteName, email: inviteEmail });
      setGeneratedCode(data.access_code);
      setShowCodeModal(true);
      
      setShowInviteModal(false);
      setInviteName("");
      setInviteEmail("");
      setInviteRole("waiter");
      fetchWorkers();

    } catch (error) {
      console.error('Ошибка:', error);
      setError(error.message);
    }
  };

  const generateNewCode = async (worker) => {
    try {
      // Генерируем новый код через Supabase функцию
      const { data: newCode, error: genError } = await supabase
        .rpc('generate_unique_code');

      if (genError) throw genError;

      const { error: updateError } = await supabase
        .from('employees')
        .update({ access_code: newCode })
        .eq('id', worker.id);

      if (updateError) throw updateError;
      
      setSelectedWorker(worker);
      setGeneratedCode(newCode);
      setShowCodeModal(true);
      fetchWorkers();
      
    } catch (error) {
      console.error('Error:', error);
      alert("Ошибка генерации кода");
    }
  };

  const deleteWorker = async (workerId) => {
    if (!window.confirm('Удалить сотрудника?')) return;

    try {
      const { error } = await supabase
        .from('employees')
        .delete()
        .eq('id', workerId);

      if (error) throw error;
      
      alert('✅ Сотрудник удален');
      fetchWorkers();
    } catch (error) {
      alert('Ошибка удаления');
    }
  };

  const getRoleIcon = (role) => {
    switch(role) {
      case 'waiter': return '🍽️';
      case 'kitchen': return '🍳';
      case 'manager': return '📊';
      default: return '👤';
    }
  };

  const getRoleName = (role) => {
    switch(role) {
      case 'waiter': return 'Официант';
      case 'kitchen': return 'Повар';
      case 'manager': return 'Менеджер';
      default: return 'Сотрудник';
    }
  };

  const getRoleColor = (role) => {
    switch(role) {
      case 'waiter': return '#3498db';
      case 'kitchen': return '#e67e22';
      case 'manager': return '#2ecc71';
      default: return '#95a5a6';
    }
  };

  if (loading) return <div className="workers-loading"><div className="loading-spinner"></div><p>Загрузка...</p></div>;

  return (
    <div className="workers-section">
      <div className="section-headerr">
        <div className="header-title">
          <span className="header-emoji"><FaUsers /></span>
          <h2>Сотрудники</h2>
        </div>
        <button className="add-worker-btn" onClick={() => setShowInviteModal(true)}>
          <MdPersonAdd /> Добавить
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="workers-stats">
        <div className="stat-card"><span className="stat-value">{workers.length}</span><span className="stat-label">Всего</span></div>
        <div className="stat-card"><span className="stat-value">{workers.filter(w => w.role === 'waiter').length}</span><span className="stat-label">Официантов</span></div>
        <div className="stat-card"><span className="stat-value">{workers.filter(w => w.role === 'kitchen').length}</span><span className="stat-label">Поваров</span></div>
        <div className="stat-card"><span className="stat-value">{workers.filter(w => w.role === 'manager').length}</span><span className="stat-label">Менеджеров</span></div>
      </div>

      <div className="workers-grid">
        {workers.length === 0 ? (
          <div className="no-workers">
            <div className="empty-icon"><FaUsers /></div>
            <h3>Нет сотрудников</h3>
            <p>Нажмите "Добавить"</p>
          </div>
        ) : (
          workers.map(worker => (
            <div key={worker.id} className="worker-card">
              <div className="worker-avatar" style={{ background: getRoleColor(worker.role) }}>
                {getRoleIcon(worker.role)}
              </div>
              <div className="worker-info">
                <h4>{worker.full_name}</h4>
                <p className="worker-email">{worker.email}</p>
                <div className="worker-tags">
                  <span className={`worker-role ${worker.role}`}>{getRoleName(worker.role)}</span>
                  <span className="worker-code">Код: {worker.access_code}</span>
                </div>
              </div>
              <div className="worker-actions">
                <button onClick={() => generateNewCode(worker)} className="code-btn" title="Новый код"><MdKey /></button>
                <button onClick={() => deleteWorker(worker.id)} className="delete-worker-btn"><MdDelete /></button>
              </div>
            </div>
          ))
        )}
      </div>

      {showInviteModal && (
        <div className="modal-overlay" onClick={() => setShowInviteModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>➕ Добавить сотрудника</h3>
              <button className="close-btn" onClick={() => setShowInviteModal(false)}><MdClose /></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Имя сотрудника *</label>
                <input type="text" value={inviteName} onChange={(e) => setInviteName(e.target.value)} placeholder="Иван Иванов" required autoFocus />
              </div>
              <div className="form-group">
                <label>Email *</label>
                <input type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="ivan@example.com" required />
              </div>
              <div className="form-group">
                <label>Должность *</label>
                <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value)}>
                  <option value="waiter">🍽️ Официант</option>
                  <option value="kitchen">🍳 Повар</option>
                  <option value="manager">📊 Менеджер</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="cancel-btn" onClick={() => setShowInviteModal(false)}>Отмена</button>
              <button className="confirm-btn" onClick={addWorker}>Добавить</button>
            </div>
          </div>
        </div>
      )}

      {showCodeModal && selectedWorker && (
        <div className="modal-overlay" onClick={() => setShowCodeModal(false)}>
          <div className="modal-content code-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>🔑 Код доступа</h3>
              <button className="close-btn" onClick={() => setShowCodeModal(false)}><MdClose /></button>
            </div>
            <div className="modal-body">
              <div className="code-value">{generatedCode}</div>
              <p className="employee-info">Сотрудник: {selectedWorker.full_name}</p>
              <p className="employee-info">Email: {selectedWorker.email}</p>
              <button 
                className="copy-code-btn"
                onClick={() => {
                  navigator.clipboard.writeText(generatedCode);
                  alert("✅ Код скопирован!");
                }}
              >
                📋 Скопировать код
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Workers;
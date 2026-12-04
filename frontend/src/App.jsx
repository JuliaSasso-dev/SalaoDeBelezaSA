import React, { useState, useEffect, useRef } from 'react';
import Button from './components/Button';
import InputField from './components/InputField';
import Sidebar from './components/Sidebar';
import Modal from './components/Modal';
import './App.css';

const SERVICES_LIST = [
  'Corte & Escova',
  'Coloração & Mechas',
  'Tratamentos Capilares',
  'Manicure & Pedicure',
  'Design de Sobrancelhas',
  'Maquiagem Profissional',
];

const STORAGE_KEYS = {
  USERS: 'lumiere_registered_users',
  CURRENT_USER: 'lumiere_current_user',
  APPOINTMENTS: 'lumiere_appointments',
  THEME: 'lumiere_theme',
};

const DEFAULT_USERS = [
  {
    nome: 'Maria Silva',
    email: 'maria@gmail.com',
    senha: '123',
    tipoPerfil: 'cliente',
  },
];

const DEFAULT_APPOINTMENTS = [
  {
    id: 1,
    email: 'maria@gmail.com',
    servico: 'Corte & Escova',
    data: '2026-12-25',
    hora: '14:00',
  },
];

const formatPhone = (value) => {
  const digits = value.replace(/\D/g, '').slice(0, 11);

  if (digits.length <= 2) {
    return digits.length ? `(${digits}` : '';
  }
  if (digits.length <= 6) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  }
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
};

export default function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAppointmentsModalOpen, setIsAppointmentsModalOpen] = useState(false);
  const [isSettingsMenuOpen, setIsSettingsMenuOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');

  const settingsMenuRef = useRef(null);

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
  });

  const [registeredUsers, setRegisteredUsers] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.USERS);
      return saved ? JSON.parse(saved) : DEFAULT_USERS;
    } catch {
      return DEFAULT_USERS;
    }
  });

  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [appointments, setAppointments] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.APPOINTMENTS);
      return saved ? JSON.parse(saved) : DEFAULT_APPOINTMENTS;
    } catch {
      return DEFAULT_APPOINTMENTS;
    }
  });

  const [editingAppointment, setEditingAppointment] = useState(null);

  const [formData, setFormData] = useState({
    nome: '',
    telefone: '',
    servicos: ['Corte & Escova'],
    scheduleByService: {
      'Corte & Escova': { data: '', hora: '' },
    },
  });

  const [authData, setAuthData] = useState({
    nome: '',
    email: '',
    senha: '',
    tipoPerfil: 'cliente',
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(registeredUsers));
  }, [registeredUsers]);

  useEffect(() => {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    }
  }, [user]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.APPOINTMENTS, JSON.stringify(appointments));
  }, [appointments]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (settingsMenuRef.current && !settingsMenuRef.current.contains(event.target)) {
        setIsSettingsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const todayFormatted = new Date().toISOString().split('T')[0];

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleOpenAppointmentsFromGear = () => {
    setIsSettingsMenuOpen(false);
    if (!user) {
      setAuthMode('login');
      setIsAuthModalOpen(true);
      return;
    }
    setIsAppointmentsModalOpen(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: name === 'telefone' ? formatPhone(value) : value,
    });
  };

  const handleToggleService = (serviceName) => {
    setFormData((prev) => {
      if (editingAppointment) {
        const existingSchedule = prev.scheduleByService[serviceName] || { data: '', hora: '' };
        return {
          ...prev,
          servicos: [serviceName],
          scheduleByService: {
            [serviceName]: existingSchedule,
          },
        };
      }

      const alreadySelected = prev.servicos.includes(serviceName);
      if (alreadySelected) {
        const nextServicos = prev.servicos.filter((item) => item !== serviceName);
        const nextSchedule = { ...prev.scheduleByService };
        delete nextSchedule[serviceName];
        return {
          ...prev,
          servicos: nextServicos,
          scheduleByService: nextSchedule,
        };
      }

      return {
        ...prev,
        servicos: [...prev.servicos, serviceName],
        scheduleByService: {
          ...prev.scheduleByService,
          [serviceName]: prev.scheduleByService[serviceName] || { data: '', hora: '' },
        },
      };
    });
  };

  const handleServiceScheduleChange = (serviceName, field, value) => {
    setFormData((prev) => ({
      ...prev,
      scheduleByService: {
        ...prev.scheduleByService,
        [serviceName]: {
          ...(prev.scheduleByService[serviceName] || { data: '', hora: '' }),
          [field]: value,
        },
      },
    }));
  };

  const handleCopyFirstScheduleToAll = () => {
    if (formData.servicos.length < 2) return;
    const firstService = formData.servicos[0];
    const sourceSchedule = formData.scheduleByService[firstService];
    if (!sourceSchedule?.data && !sourceSchedule?.hora) return;

    setFormData((prev) => {
      const updatedSchedule = { ...prev.scheduleByService };
      prev.servicos.forEach((srv) => {
        updatedSchedule[srv] = {
          data: sourceSchedule.data || updatedSchedule[srv]?.data || '',
          hora: sourceSchedule.hora || updatedSchedule[srv]?.hora || '',
        };
      });
      return { ...prev, scheduleByService: updatedSchedule };
    });
  };

  const handleAuthChange = (e) => {
    setAuthData({ ...authData, [e.target.name]: e.target.value });
  };

  const handleOpenBooking = () => {
    if (!user) {
      setAuthMode('login');
      setIsAuthModalOpen(true);
    } else {
      setEditingAppointment(null);
      setFormData({
        nome: user.nome,
        telefone: '',
        servicos: ['Corte & Escova'],
        scheduleByService: {
          'Corte & Escova': { data: '', hora: '' },
        },
      });
      setIsBookingModalOpen(true);
    }
  };

  const handleAuthSubmit = (e) => {
    e.preventDefault();

    if (authMode === 'login') {
      const existingUser = registeredUsers.find(
        (u) =>
          u.email.toLowerCase() === authData.email.trim().toLowerCase() &&
          u.senha === authData.senha
      );

      if (!existingUser) {
        alert('Erro: Conta não encontrada ou senha incorreta! Cadastre-se antes de fazer login.');
        return;
      }

      setUser(existingUser);
      alert(`Login efetuado com sucesso! Bem-vindo(a), ${existingUser.nome}.`);
    } else {
      const gmailRegex = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;
      if (!gmailRegex.test(authData.email.trim())) {
        alert('Erro: Por favor, informe um e-mail válido terminado em @gmail.com (exemplo: usuario@gmail.com).');
        return;
      }

      const emailExists = registeredUsers.some(
        (u) => u.email.toLowerCase() === authData.email.trim().toLowerCase()
      );

      if (emailExists) {
        alert('Erro: Este e-mail já está cadastrado! Alterne para a aba de Login.');
        return;
      }

      const newUser = {
        nome: authData.nome.trim(),
        email: authData.email.trim(),
        senha: authData.senha,
        tipoPerfil: authData.tipoPerfil,
      };

      setRegisteredUsers((prev) => [...prev, newUser]);
      setUser(newUser);
      alert(`Conta criada com sucesso para ${newUser.nome}!`);
    }

    setIsAuthModalOpen(false);
    setIsBookingModalOpen(true);
    setAuthData({ nome: '', email: '', senha: '', tipoPerfil: 'cliente' });
  };

  const validateSingleSchedule = (serviceName, schedule) => {
    if (!schedule?.data || !schedule?.hora) {
      alert(`Erro: Informe a data e o horário para o serviço "${serviceName}".`);
      return false;
    }

    const [year, month, day] = schedule.data.split('-');
    if (!year || year.length !== 4 || parseInt(year, 10) < 2024) {
      alert(`Erro no serviço "${serviceName}": insira uma data válida (com ano completo a partir de 2024).`);
      return false;
    }

    const selectedDate = new Date(parseInt(year, 10), parseInt(month, 10) - 1, parseInt(day, 10));
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate < today) {
      alert(`Erro no serviço "${serviceName}": não é permitido agendar para datas que já passaram.`);
      return false;
    }

    return true;
  };

  const handleBookingSubmit = (e) => {
    e.preventDefault();

    if (!user) {
      setIsBookingModalOpen(false);
      setAuthMode('login');
      setIsAuthModalOpen(true);
      return;
    }

    const phoneDigits = formData.telefone.replace(/\D/g, '');
    if (phoneDigits.length < 10 || phoneDigits.length > 11) {
      alert('Erro: Informe um número de telefone válido com DDD (ex: (00) 00000-0000).');
      return;
    }

    if (!formData.servicos || formData.servicos.length === 0) {
      alert('Erro: Selecione pelo menos um serviço para agendar.');
      return;
    }

    for (const serviceName of formData.servicos) {
      const schedule = formData.scheduleByService[serviceName];
      if (!validateSingleSchedule(serviceName, schedule)) {
        return;
      }
    }

    if (editingAppointment) {
      const chosenService = formData.servicos[0];
      const chosenSchedule = formData.scheduleByService[chosenService];

      setAppointments((prev) =>
        prev.map((app) =>
          app.id === editingAppointment.id
            ? {
                ...app,
                servico: chosenService,
                data: chosenSchedule.data,
                hora: chosenSchedule.hora,
              }
            : app
        )
      );
      alert('Agendamento alterado com sucesso!');
    } else {
      const baseId = Date.now();
      const newAppointments = formData.servicos.map((servicoName, index) => {
        const sch = formData.scheduleByService[servicoName];
        return {
          id: baseId + index,
          email: user.email,
          servico: servicoName,
          data: sch.data,
          hora: sch.hora,
        };
      });

      setAppointments((prev) => [...prev, ...newAppointments]);

      const resumo = newAppointments
        .map(
          (item) =>
            `• ${item.servico}: ${item.data.split('-').reverse().join('/')} às ${item.hora}`
        )
        .join('\n');

      alert(
        `Agendamento(s) confirmado(s) para ${formData.nome || user.nome}:\n\n${resumo}`
      );
    }

    setIsBookingModalOpen(false);
    setEditingAppointment(null);
    setFormData({
      nome: '',
      telefone: '',
      servicos: ['Corte & Escova'],
      scheduleByService: {
        'Corte & Escova': { data: '', hora: '' },
      },
    });
  };

  const handleEditClick = (app) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const appointmentDate = new Date(app.data + 'T00:00:00');
    const diffTime = appointmentDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 3) {
      alert('Não é possível alterar este agendamento pois falta menos de 3 dias para a data marcada.');
      return;
    }

    setEditingAppointment(app);
    setFormData({
      nome: user.nome,
      telefone: '',
      servicos: [app.servico],
      scheduleByService: {
        [app.servico]: { data: app.data, hora: app.hora },
      },
    });
    setIsAppointmentsModalOpen(false);
    setIsBookingModalOpen(true);
  };

  const handleLogout = () => {
    setUser(null);
    setIsSettingsMenuOpen(false);
    alert('Você saiu da sua conta.');
  };

  const userAppointments = user
    ? appointments.filter((a) => a.email.toLowerCase() === user.email.toLowerCase())
    : [];

  return (
    <div className="app-container">
      <header className="header">
        <div className="header-content">
          <h1 className="logo">Lumière</h1>

          <nav className="desktop-nav">
            <a href="#home">Início</a>
            <a href="#servicos">Serviços</a>
          </nav>

          <div className="header-actions">
            <div className="auth-gear-group">
              {user ? (
                <div className="user-profile-menu">
                  <span
                    className="user-greeting"
                    onClick={() => setIsAppointmentsModalOpen(true)}
                    style={{ cursor: 'pointer' }}
                    title="Clique para ver seus agendamentos"
                  >
                    Olá, <strong>{user.nome}</strong>
                  </span>
                  <Button variant="ghost" onClick={handleLogout}>
                    Sair
                  </Button>
                </div>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => {
                    setAuthMode('login');
                    setIsAuthModalOpen(true);
                  }}
                >
                  Login
                </Button>
              )}

              <div className="settings-wrapper" ref={settingsMenuRef}>
                <button
                  type="button"
                  className="gear-button"
                  onClick={() => setIsSettingsMenuOpen((prev) => !prev)}
                  title="Configurações e Perfil"
                  aria-label="Configurações e Perfil"
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                  </svg>
                </button>

                {isSettingsMenuOpen && (
                  <div className="settings-dropdown">
                    <div className="settings-dropdown-header">Opções</div>

                    <button
                      type="button"
                      className="settings-dropdown-item"
                      onClick={handleToggleTheme}
                    >
                      <span>{theme === 'light' ? '🌙 Modo Escuro' : '☀️ Modo Claro'}</span>
                      <span className="theme-pill">
                        {theme === 'light' ? 'Ativar' : 'Ativo'}
                      </span>
                    </button>

                    <button
                      type="button"
                      className="settings-dropdown-item"
                      onClick={handleOpenAppointmentsFromGear}
                    >
                      <span>📅 Meus Agendamentos</span>
                      {user && userAppointments.length > 0 && (
                        <span className="count-pill">{userAppointments.length}</span>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>

            <Button onClick={handleOpenBooking}>Agendar Horário</Button>

            <button
              className="menu-hamburger"
              onClick={() => setIsSidebarOpen(true)}
            >
              ☰
            </button>
          </div>
        </div>
      </header>

      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <section id="home" className="hero-section">
        <div className="hero-content">
          <span className="badge">Experiência Premium</span>
          <h2 className="hero-title">Realce sua beleza natural com nossos especialistas.</h2>
          <p className="hero-description">
            Oferecemos cuidados completos em cortes, coloração, estética facial e tratamentos exclusivos em um ambiente relaxante e moderno.
          </p>
          <div className="hero-buttons">
            <Button onClick={handleOpenBooking}>Agendar Horário</Button>
            <Button
              variant="outline"
              onClick={() => {
                document.getElementById('servicos')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Ver Serviços
            </Button>
          </div>
        </div>
      </section>

      <section id="servicos" className="services-section">
        <div className="services-content">
          <h3 className="section-title">Nossos Serviços</h3>
          <div className="services-grid">
            {[
              { title: 'Corte & Finalização', price: 'A partir de R$ 90' },
              { title: 'Coloração & Mechas', price: 'A partir de R$ 220' },
              { title: 'Tratamentos Capilares', price: 'A partir de R$ 130' },
              { title: 'Manicure & Pedicure', price: 'A partir de R$ 60' },
              { title: 'Design de Sobrancelhas', price: 'A partir de R$ 50' },
              { title: 'Maquiagem Profissional', price: 'A partir de R$ 180' },
            ].map((servico) => (
              <div key={servico.title} className="service-card">
                <h4>{servico.title}</h4>
                <p>{servico.price}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="footer">
        <p>© {new Date().getFullYear()} Salão Lumière</p>
      </footer>

      {/* Modal de Agendamento / Edição */}
      <Modal
        isOpen={isBookingModalOpen}
        onClose={() => {
          setIsBookingModalOpen(false);
          setEditingAppointment(null);
        }}
        title={editingAppointment ? 'Editar Agendamento' : 'Agende seu Horário'}
      >
        <form onSubmit={handleBookingSubmit} className="modal-form">
          <InputField
            label="Nome Completo"
            name="nome"
            value={formData.nome}
            onChange={handleChange}
            placeholder="Seu nome"
            required
          />

          <InputField
            label="Telefone / WhatsApp"
            name="telefone"
            type="tel"
            value={formData.telefone}
            onChange={handleChange}
            placeholder="(00) 00000-0000"
            maxLength={15}
            required
          />

          <div className="input-container services-picker-block">
            <div className="services-picker-top">
              <label className="input-label">
                {editingAppointment ? 'Serviço' : 'Serviços Desejados'}{' '}
                <span className="required-star">*</span>
              </label>
              {!editingAppointment && (
                <span className="services-selected-badge">
                  {formData.servicos.length} selecionado{formData.servicos.length === 1 ? '' : 's'}
                </span>
              )}
            </div>

            {!editingAppointment && (
              <p className="services-helper-text">
                Toque nos serviços desejados para incluir no agendamento e escolha a data/hora de cada um.
              </p>
            )}

            <div className="services-chips-grid">
              {SERVICES_LIST.map((serviceName) => {
                const isChecked = formData.servicos.includes(serviceName);
                return (
                  <label
                    key={serviceName}
                    className={`service-chip-card ${isChecked ? 'is-selected' : ''}`}
                  >
                    <input
                      type={editingAppointment ? 'radio' : 'checkbox'}
                      name="servicoSelecionado"
                      checked={isChecked}
                      onChange={() => handleToggleService(serviceName)}
                      className="service-chip-input"
                    />
                    <span className="service-chip-indicator" aria-hidden="true">
                      {isChecked ? '✓' : ''}
                    </span>
                    <span className="service-chip-label">{serviceName}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {formData.servicos.length > 0 && (
            <div className="per-service-schedule-section">
              <div className="per-service-header">
                <span className="input-label" style={{ marginBottom: 0 }}>
                  Data e Horário por Serviço
                </span>

                {!editingAppointment && formData.servicos.length > 1 && (
                  <button
                    type="button"
                    className="copy-schedule-btn"
                    onClick={handleCopyFirstScheduleToAll}
                  >
                    Repetir 1º em todos
                  </button>
                )}
              </div>

              <div className="per-service-list">
                {formData.servicos.map((serviceName) => {
                  const sch = formData.scheduleByService[serviceName] || { data: '', hora: '' };
                  return (
                    <div key={serviceName} className="per-service-card">
                      <div className="per-service-title">{serviceName}</div>
                      <div className="form-row">
                        <div className="input-container">
                          <label className="input-label">
                            Data <span className="required-star">*</span>
                          </label>
                          <input
                            type="date"
                            min={todayFormatted}
                            value={sch.data}
                            onChange={(e) =>
                              handleServiceScheduleChange(serviceName, 'data', e.target.value)
                            }
                            required
                            className="input-element"
                          />
                        </div>

                        <div className="input-container">
                          <label className="input-label">
                            Horário <span className="required-star">*</span>
                          </label>
                          <input
                            type="time"
                            value={sch.hora}
                            onChange={(e) =>
                              handleServiceScheduleChange(serviceName, 'hora', e.target.value)
                            }
                            required
                            className="input-element"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="form-submit">
            <Button type="submit" fullWidth>
              {editingAppointment
                ? 'Salvar Alterações'
                : formData.servicos.length > 1
                ? `Confirmar ${formData.servicos.length} Agendamentos`
                : 'Confirmar Agendamento'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal de Meus Agendamentos (Perfil do Cliente) */}
      <Modal
        isOpen={isAppointmentsModalOpen}
        onClose={() => setIsAppointmentsModalOpen(false)}
        title="Meus Agendamentos"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {user && (
            <div className="profile-summary-box">
              <strong>Perfil do Cliente:</strong> {user.nome} ({user.email})
            </div>
          )}

          {userAppointments.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
              Você ainda não possui horários agendados.
            </p>
          ) : (
            userAppointments.map((app) => (
              <div key={app.id} className="appointment-item-card">
                <div>
                  <strong>{app.servico}</strong>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    📅 Data: {app.data.split('-').reverse().join('/')} • ⏰ Horário: {app.hora}
                  </p>
                </div>
                <Button variant="outline" onClick={() => handleEditClick(app)}>
                  Editar
                </Button>
              </div>
            ))
          )}

          <p
            style={{
              fontSize: '0.75rem',
              color: 'var(--text-muted)',
              textAlign: 'center',
              marginTop: '8px',
            }}
          >
            AVISO: Só é permitido alterar ou editar a data/hora do agendamento até 3 dias antes da data marcada.
          </p>
        </div>
      </Modal>

      {/* Modal de Autenticação */}
      <Modal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        title={authMode === 'login' ? 'Acessar Conta' : 'Criar Conta'}
      >
        <p className="auth-notice-text">
          Faça login ou cadastre-se para prosseguir com o agendamento do seu horário.
        </p>

        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${authMode === 'login' ? 'active' : ''}`}
            onClick={() => setAuthMode('login')}
          >
            Login
          </button>
          <button
            type="button"
            className={`auth-tab ${authMode === 'register' ? 'active' : ''}`}
            onClick={() => setAuthMode('register')}
          >
            Cadastrar
          </button>
        </div>

        <form onSubmit={handleAuthSubmit} className="modal-form">
          {authMode === 'register' && (
            <InputField
              label="Nome Completo"
              name="nome"
              type="text"
              value={authData.nome}
              onChange={handleAuthChange}
              placeholder="Seu nome"
              required
            />
          )}

          <InputField
            label="E-mail"
            name="email"
            type="email"
            value={authData.email}
            onChange={handleAuthChange}
            placeholder="seu@gmail.com"
            required
          />

          <InputField
            label="Senha"
            name="senha"
            type="password"
            value={authData.senha}
            onChange={handleAuthChange}
            placeholder="••••••••"
            required
          />

          {authMode === 'register' && (
            <div className="input-container">
              <label htmlFor="tipoPerfil" className="input-label">
                Tipo de Acesso
              </label>
              <select
                id="tipoPerfil"
                name="tipoPerfil"
                value={authData.tipoPerfil}
                onChange={handleAuthChange}
                className="input-element"
              >
                <option value="cliente">Cliente (Agendamentos)</option>
                <option value="funcionario">Funcionário / Equipe</option>
                <option value="dono">Dono / Gestão</option>
              </select>
            </div>
          )}

          <div className="form-submit">
            <Button type="submit" fullWidth>
              {authMode === 'login' ? 'Entrar e Continuar Agendamento' : 'Cadastrar e Continuar Agendamento'}
            </Button>
          </div>

          <div className="auth-switch-footer">
            {authMode === 'login' ? (
              <p>
                Ainda não tem conta?{' '}
                <button
                  type="button"
                  className="auth-link-action"
                  onClick={() => setAuthMode('register')}
                >
                  Cadastre-se aqui
                </button>
              </p>
            ) : (
              <p>
                Já possui uma conta?{' '}
                <button
                  type="button"
                  className="auth-link-action"
                  onClick={() => setAuthMode('login')}
                >
                  Faça login
                </button>
              </p>
            )}
          </div>
        </form>
      </Modal>
    </div>
  );
}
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

const PROFESSIONALS_BY_SERVICE = {
  'Corte & Escova': ['Camila Rocha', 'Rafael Mendes', 'Sem preferência'],
  'Coloração & Mechas': ['Camila Rocha', 'Beatriz Lima', 'Sem preferência'],
  'Tratamentos Capilares': ['Beatriz Lima', 'Rafael Mendes', 'Sem preferência'],
  'Manicure & Pedicure': ['Juliana Alves', 'Fernanda Costa', 'Sem preferência'],
  'Design de Sobrancelhas': ['Larissa Martins', 'Juliana Alves', 'Sem preferência'],
  'Maquiagem Profissional': ['Larissa Martins', 'Helena Souza', 'Sem preferência'],
};

const HOME_SERVICES_CARDS = [
  { title: 'Corte & Escova', serviceName: 'Corte & Escova', price: 'A partir de R$ 90' },
  { title: 'Coloração & Mechas', serviceName: 'Coloração & Mechas', price: 'A partir de R$ 220' },
  { title: 'Tratamentos Capilares', serviceName: 'Tratamentos Capilares', price: 'A partir de R$ 130' },
  { title: 'Manicure & Pedicure', serviceName: 'Manicure & Pedicure', price: 'A partir de R$ 60' },
  { title: 'Design de Sobrancelhas', serviceName: 'Design de Sobrancelhas', price: 'A partir de R$ 50' },
  { title: 'Maquiagem Profissional', serviceName: 'Maquiagem Profissional', price: 'A partir de R$ 180' },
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
    profissional: 'Camila Rocha',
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

const timeToMinutes = (timeStr) => {
  if (!timeStr || !timeStr.includes(':')) return NaN;
  const [h, m] = timeStr.split(':').map((n) => parseInt(n, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return NaN;
  return h * 60 + m;
};

const formatDateBR = (dateStr) => {
  if (!dateStr) return '';
  return dateStr.split('-').reverse().join('/');
};

const formatDateISO = (dateObj) => {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getMaxBookingDate = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const targetYear = today.getFullYear();
  const targetMonth = today.getMonth() + 9;
  const lastDayOfTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
  const clampedDay = Math.min(today.getDate(), lastDayOfTargetMonth);
  return new Date(targetYear, targetMonth, clampedDay);
};

export default function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAppointmentsModalOpen, setIsAppointmentsModalOpen] = useState(false);
  const [isSettingsMenuOpen, setIsSettingsMenuOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [pendingService, setPendingService] = useState(null);
  const [confirmingCancelId, setConfirmingCancelId] = useState(null);

  const [toast, setToast] = useState(null);
  const [bookingFeedback, setBookingFeedback] = useState('');
  const [authFeedback, setAuthFeedback] = useState('');
  const [appointmentsFeedback, setAppointmentsFeedback] = useState('');

  const settingsMenuRef = useRef(null);
  const toastTimerRef = useRef(null);
  const bookingFeedbackRef = useRef(null);

  const showToast = (message, type = 'success') => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 5000);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!bookingFeedback) return;

    const frame = requestAnimationFrame(() => {
      const alertEl = bookingFeedbackRef.current;
      if (!alertEl) return;

      alertEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

      let parent = alertEl.parentElement;
      while (parent && parent !== document.body) {
        const style = window.getComputedStyle(parent);
        const canScroll =
          (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
          parent.scrollHeight > parent.clientHeight;
        if (canScroll) {
          parent.scrollTo({ top: 0, behavior: 'smooth' });
          break;
        }
        parent = parent.parentElement;
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [bookingFeedback]);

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
      'Corte & Escova': { data: '', hora: '', profissional: '' },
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

  const todayFormatted = formatDateISO(new Date());
  const maxBookingDateObj = getMaxBookingDate();
  const maxBookingDateFormatted = formatDateISO(maxBookingDateObj);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleOpenAppointmentsFromGear = () => {
    setIsSettingsMenuOpen(false);
    if (!user) {
      setAuthFeedback('');
      setAuthMode('login');
      setIsAuthModalOpen(true);
      return;
    }
    setAppointmentsFeedback('');
    setConfirmingCancelId(null);
    setIsAppointmentsModalOpen(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setBookingFeedback('');
    setFormData({
      ...formData,
      [name]: name === 'telefone' ? formatPhone(value) : value,
    });
  };

  const handleToggleService = (serviceName) => {
    setBookingFeedback('');
    setFormData((prev) => {
      if (editingAppointment) {
        const existingSchedule = prev.scheduleByService[serviceName] || {
          data: '',
          hora: '',
          profissional: '',
        };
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
          [serviceName]: prev.scheduleByService[serviceName] || {
            data: '',
            hora: '',
            profissional: '',
          },
        },
      };
    });
  };

  const handleServiceScheduleChange = (serviceName, field, value) => {
    setBookingFeedback('');
    setFormData((prev) => ({
      ...prev,
      scheduleByService: {
        ...prev.scheduleByService,
        [serviceName]: {
          ...(prev.scheduleByService[serviceName] || { data: '', hora: '', profissional: '' }),
          [field]: value,
        },
      },
    }));
  };

  const handleAuthChange = (e) => {
    setAuthFeedback('');
    setAuthData({ ...authData, [e.target.name]: e.target.value });
  };

  const handleOpenBooking = (preselectedService = 'Corte & Escova') => {
    const initialService = SERVICES_LIST.includes(preselectedService)
      ? preselectedService
      : 'Corte & Escova';

    if (!user) {
      setPendingService(initialService);
      setAuthFeedback('');
      setAuthMode('login');
      setIsAuthModalOpen(true);
    } else {
      setPendingService(null);
      setEditingAppointment(null);
      setBookingFeedback('');
      setFormData({
        nome: user.nome,
        telefone: '',
        servicos: [initialService],
        scheduleByService: {
          [initialService]: { data: '', hora: '', profissional: '' },
        },
      });
      setIsBookingModalOpen(true);
    }
  };

  const handleAuthSubmit = (e) => {
    e.preventDefault();
    setAuthFeedback('');

    let loggedUser = null;

    if (authMode === 'login') {
      const existingUser = registeredUsers.find(
        (u) =>
          u.email.toLowerCase() === authData.email.trim().toLowerCase() &&
          u.senha === authData.senha
      );

      if (!existingUser) {
        setAuthFeedback('Conta não encontrada ou senha incorreta. Cadastre-se antes de fazer login.');
        return;
      }

      loggedUser = existingUser;
      setUser(existingUser);
      showToast(`Login efetuado com sucesso! Bem-vindo(a), ${existingUser.nome}.`);
    } else {
      const gmailRegex = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;
      if (!gmailRegex.test(authData.email.trim())) {
        setAuthFeedback('Informe um e-mail válido terminado em @gmail.com (ex.: usuario@gmail.com).');
        return;
      }

      const emailExists = registeredUsers.some(
        (u) => u.email.toLowerCase() === authData.email.trim().toLowerCase()
      );

      if (emailExists) {
        setAuthFeedback('Este e-mail já está cadastrado. Alterne para a aba de Login.');
        return;
      }

      const newUser = {
        nome: authData.nome.trim(),
        email: authData.email.trim(),
        senha: authData.senha,
        tipoPerfil: 'cliente',
      };

      loggedUser = newUser;
      setRegisteredUsers((prev) => [...prev, newUser]);
      setUser(newUser);
      showToast(`Conta criada com sucesso para ${newUser.nome}!`);
    }

    const chosenInitialService = pendingService || 'Corte & Escova';
    setPendingService(null);
    setEditingAppointment(null);
    setBookingFeedback('');
    setFormData({
      nome: loggedUser.nome,
      telefone: '',
      servicos: [chosenInitialService],
      scheduleByService: {
        [chosenInitialService]: { data: '', hora: '', profissional: '' },
      },
    });

    setIsAuthModalOpen(false);
    setIsBookingModalOpen(true);
    setAuthData({ nome: '', email: '', senha: '', tipoPerfil: 'cliente' });
  };

  const validateSingleSchedule = (serviceName, schedule) => {
    if (!schedule?.profissional) {
      setBookingFeedback(`Escolha o profissional para o serviço "${serviceName}".`);
      return false;
    }

    if (!schedule?.data || !schedule?.hora) {
      setBookingFeedback(`Informe a data e o horário para o serviço "${serviceName}".`);
      return false;
    }

    const [year, month, day] = schedule.data.split('-');
    if (!year || year.length !== 4 || parseInt(year, 10) < 2024) {
      setBookingFeedback(`No serviço "${serviceName}", insira uma data válida (ano completo a partir de 2024).`);
      return false;
    }

    const selectedDate = new Date(parseInt(year, 10), parseInt(month, 10) - 1, parseInt(day, 10));
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate < today) {
      setBookingFeedback(`No serviço "${serviceName}", não é permitido agendar para datas que já passaram.`);
      return false;
    }

    const maxDate = getMaxBookingDate();
    if (selectedDate > maxDate) {
      setBookingFeedback(
        `No serviço "${serviceName}", só é permitido agendar com até 9 meses de antecedência (data máxima: ${formatDateBR(formatDateISO(maxDate))}).`
      );
      return false;
    }

    const [hourStr, minuteStr] = schedule.hora.split(':');
    const hour = parseInt(hourStr, 10);
    const minute = parseInt(minuteStr, 10);

    const OPEN_HOUR = 9;
    const CLOSE_HOUR = 19;
    const CLOSE_MINUTE = 0;

    const isInvalidTime =
      Number.isNaN(hour) ||
      Number.isNaN(minute) ||
      hour < OPEN_HOUR ||
      hour > CLOSE_HOUR ||
      (hour === CLOSE_HOUR && minute > CLOSE_MINUTE);

    if (isInvalidTime) {
      setBookingFeedback(`No serviço "${serviceName}", só é permitido agendar entre 09:00 e 19:00.`);
      return false;
    }

    return true;
  };

  const handleBookingSubmit = (e) => {
    e.preventDefault();
    setBookingFeedback('');

    if (!user) {
      setIsBookingModalOpen(false);
      setAuthFeedback('');
      setAuthMode('login');
      setIsAuthModalOpen(true);
      return;
    }

    const phoneDigits = formData.telefone.replace(/\D/g, '');
    if (phoneDigits.length < 10 || phoneDigits.length > 11) {
      setBookingFeedback('Informe um número de telefone válido com DDD (ex.: (00) 00000-0000).');
      return;
    }

    if (!formData.servicos || formData.servicos.length === 0) {
      setBookingFeedback('Selecione pelo menos um serviço para agendar.');
      return;
    }

    for (const serviceName of formData.servicos) {
      const schedule = formData.scheduleByService[serviceName];
      if (!validateSingleSchedule(serviceName, schedule)) {
        return;
      }
    }

    const MIN_GAP_MINUTES = 60;

    for (let i = 0; i < formData.servicos.length; i++) {
      const srvA = formData.servicos[i];
      const schA = formData.scheduleByService[srvA];
      const minA = timeToMinutes(schA.hora);

      for (let j = i + 1; j < formData.servicos.length; j++) {
        const srvB = formData.servicos[j];
        const schB = formData.scheduleByService[srvB];
        const minB = timeToMinutes(schB.hora);

        if (schA.data === schB.data && Math.abs(minA - minB) < MIN_GAP_MINUTES) {
          setBookingFeedback(
            `No mesmo dia (${formatDateBR(schA.data)}), os serviços "${srvA}" (${schA.hora}) e "${srvB}" (${schB.hora}) precisam ter pelo menos 1 hora de diferença.`
          );
          return;
        }
      }
    }

    for (const serviceName of formData.servicos) {
      const sch = formData.scheduleByService[serviceName];
      const minNew = timeToMinutes(sch.hora);

      const userSameDayConflict = appointments.find((app) => {
        if (editingAppointment && app.id === editingAppointment.id) return false;
        if (app.email.toLowerCase() !== user.email.toLowerCase()) return false;
        if (app.data !== sch.data) return false;
        const minExisting = timeToMinutes(app.hora);
        return Math.abs(minNew - minExisting) < MIN_GAP_MINUTES;
      });

      if (userSameDayConflict) {
        setBookingFeedback(
          `Você já possui o serviço "${userSameDayConflict.servico}" às ${userSameDayConflict.hora} no dia ${formatDateBR(sch.data)}. Deixe pelo menos 1 hora de diferença entre os atendimentos do mesmo dia.`
        );
        return;
      }

      const hasSavedConflict = appointments.some(
        (app) =>
          (!editingAppointment || app.id !== editingAppointment.id) &&
          app.profissional === sch.profissional &&
          app.data === sch.data &&
          app.hora === sch.hora
      );

      if (hasSavedConflict) {
        setBookingFeedback(
          `Já existe um agendamento com "${sch.profissional}" no dia ${formatDateBR(sch.data)} às ${sch.hora}. Escolha outro horário ou profissional.`
        );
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
                profissional: chosenSchedule.profissional,
                data: chosenSchedule.data,
                hora: chosenSchedule.hora,
              }
            : app
        )
      );
      showToast('Agendamento alterado com sucesso!');
    } else {
      const baseId = Date.now();
      const newAppointments = formData.servicos.map((servicoName, index) => {
        const sch = formData.scheduleByService[servicoName];
        return {
          id: baseId + index,
          email: user.email,
          servico: servicoName,
          profissional: sch.profissional,
          data: sch.data,
          hora: sch.hora,
        };
      });

      setAppointments((prev) => [...prev, ...newAppointments]);

      const resumo = newAppointments
        .map(
          (item) =>
            `${item.servico} (${item.profissional}) — ${formatDateBR(item.data)} às ${item.hora}`
        )
        .join(' | ');

      showToast(
        `Agendamento confirmado para ${formData.nome || user.nome}: ${resumo}`
      );
    }

    setIsBookingModalOpen(false);
    setEditingAppointment(null);
    setBookingFeedback('');
    setFormData({
      nome: '',
      telefone: '',
      servicos: ['Corte & Escova'],
      scheduleByService: {
        'Corte & Escova': { data: '', hora: '', profissional: '' },
      },
    });
  };

  const getDaysUntilAppointment = (dateStr) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const appointmentDate = new Date(dateStr + 'T00:00:00');
    const diffTime = appointmentDate - today;
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const handleEditClick = (app) => {
    setAppointmentsFeedback('');
    setConfirmingCancelId(null);
    const diffDays = getDaysUntilAppointment(app.data);

    if (diffDays < 3) {
      setAppointmentsFeedback(
        'Não é possível alterar este agendamento pois falta menos de 3 dias para a data marcada.'
      );
      return;
    }

    setEditingAppointment(app);
    setBookingFeedback('');
    setFormData({
      nome: user.nome,
      telefone: '',
      servicos: [app.servico],
      scheduleByService: {
        [app.servico]: {
          data: app.data,
          hora: app.hora,
          profissional: app.profissional || '',
        },
      },
    });
    setIsAppointmentsModalOpen(false);
    setIsBookingModalOpen(true);
  };

  const handleCancelClick = (app) => {
    setAppointmentsFeedback('');
    const diffDays = getDaysUntilAppointment(app.data);

    if (diffDays < 3) {
      setAppointmentsFeedback(
        'Não é possível cancelar este agendamento pois falta menos de 3 dias para a data marcada.'
      );
      return;
    }

    setConfirmingCancelId(app.id);
  };

  const handleConfirmCancel = (app) => {
    setAppointments((prev) => prev.filter((item) => item.id !== app.id));
    setConfirmingCancelId(null);
    setAppointmentsFeedback('');
    showToast(`Agendamento de "${app.servico}" (${formatDateBR(app.data)} às ${app.hora}) cancelado.`);
  };

  const handleLogout = () => {
    setUser(null);
    setConfirmingCancelId(null);
    setIsSettingsMenuOpen(false);
    showToast('Você saiu da sua conta.');
  };

  const userAppointments = user
    ? appointments.filter((a) => a.email.toLowerCase() === user.email.toLowerCase())
    : [];

  const actionButtonStyle = {
    backgroundColor: 'var(--primary-color, #b45309)',
    borderColor: 'var(--primary-color, #b45309)',
    color: '#000000',
  };

  const inlineErrorBoxStyle = {
    backgroundColor: '#fef2f2',
    border: '1px solid #f87171',
    color: '#991b1b',
    padding: '10px 14px',
    borderRadius: '8px',
    fontSize: '0.875rem',
    lineHeight: '1.4',
  };

  return (
    <div className="app-container">
      {toast && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 9999,
            maxWidth: '420px',
            backgroundColor: toast.type === 'error' ? '#991b1b' : '#1f2937',
            color: '#ffffff',
            borderLeft: `4px solid ${toast.type === 'error' ? '#f87171' : '#d97706'}`,
            padding: '14px 16px',
            borderRadius: '10px',
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.22)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '12px',
            fontSize: '0.9rem',
            lineHeight: '1.4',
          }}
        >
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Fechar notificação"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#d1d5db',
              cursor: 'pointer',
              fontSize: '1rem',
              lineHeight: 1,
              padding: '2px',
            }}
          >
            ✕
          </button>
        </div>
      )}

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
                    onClick={() => {
                      setAppointmentsFeedback('');
                      setConfirmingCancelId(null);
                      setIsAppointmentsModalOpen(true);
                    }}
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
                    setAuthFeedback('');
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

            <Button onClick={() => handleOpenBooking()}>Agendar Horário</Button>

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
            <Button onClick={() => handleOpenBooking()}>Agendar Horário</Button>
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
            {HOME_SERVICES_CARDS.map((servico) => (
              <div
                key={servico.title}
                className="service-card"
                onClick={() => handleOpenBooking(servico.serviceName)}
                style={{ cursor: 'pointer' }}
                title={`Clique para agendar ${servico.title}`}
              >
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
          setBookingFeedback('');
        }}
        title={editingAppointment ? 'Editar Agendamento' : 'Agende seu Horário'}
      >
        <form onSubmit={handleBookingSubmit} className="modal-form">
          {bookingFeedback && (
            <div ref={bookingFeedbackRef} role="alert" style={inlineErrorBoxStyle}>
              {bookingFeedback}
            </div>
          )}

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
                Toque nos serviços desejados para incluir no agendamento e escolha o profissional, a data e o horário de cada um.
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
                      name={editingAppointment ? 'servicoSelecionado' : `servico_${serviceName}`}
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
                  Profissional, Data e Horário por Serviço
                </span>
              </div>

              <div className="per-service-list">
                {formData.servicos.map((serviceName) => {
                  const sch = formData.scheduleByService[serviceName] || {
                    data: '',
                    hora: '',
                    profissional: '',
                  };
                  const availableProfessionals = PROFESSIONALS_BY_SERVICE[serviceName] || [
                    'Sem preferência',
                  ];

                  return (
                    <div key={serviceName} className="per-service-card">
                      <div className="per-service-title">{serviceName}</div>

                      <div className="input-container" style={{ marginBottom: '12px' }}>
                        <label className="input-label">
                          Profissional <span className="required-star">*</span>
                        </label>
                        <select
                          value={sch.profissional}
                          onChange={(e) =>
                            handleServiceScheduleChange(
                              serviceName,
                              'profissional',
                              e.target.value
                            )
                          }
                          required
                          className="input-element"
                        >
                          <option value="">Selecione quem vai atender...</option>
                          {availableProfessionals.map((prof) => (
                            <option key={prof} value={prof}>
                              {prof}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="form-row">
                        <div className="input-container">
                          <label className="input-label">
                            Data <span className="required-star">*</span>
                          </label>
                          <input
                            type="date"
                            min={todayFormatted}
                            max={maxBookingDateFormatted}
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
        onClose={() => {
          setIsAppointmentsModalOpen(false);
          setAppointmentsFeedback('');
          setConfirmingCancelId(null);
        }}
        title="Meus Agendamentos"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {appointmentsFeedback && (
            <div role="alert" style={inlineErrorBoxStyle}>
              {appointmentsFeedback}
            </div>
          )}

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
                    💇‍♀️ Profissional: {app.profissional || 'Sem preferência'}
                  </p>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    📅 Data: {formatDateBR(app.data)} • ⏰ Horário: {app.hora}
                  </p>
                </div>

                {confirmingCancelId === app.id ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-end' }}>
                    <span style={{ fontSize: '0.8rem', color: '#991b1b', fontWeight: 500 }}>
                      Cancelar este horário?
                    </span>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <Button
                        style={actionButtonStyle}
                        onClick={() => handleConfirmCancel(app)}
                      >
                        Sim, cancelar
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setConfirmingCancelId(null)}
                      >
                        Manter
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <Button
                      style={actionButtonStyle}
                      onClick={() => handleEditClick(app)}
                    >
                      Editar
                    </Button>
                    <Button
                      style={actionButtonStyle}
                      onClick={() => handleCancelClick(app)}
                    >
                      Cancelar
                    </Button>
                  </div>
                )}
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
            AVISO: Só é permitido alterar, editar ou cancelar o agendamento até 3 dias antes da data marcada.
          </p>
        </div>
      </Modal>

      {/* Modal de Autenticação */}
      <Modal
        isOpen={isAuthModalOpen}
        onClose={() => {
          setIsAuthModalOpen(false);
          setPendingService(null);
          setAuthFeedback('');
        }}
        title={authMode === 'login' ? 'Acessar Conta' : 'Criar Conta'}
      >
        <p className="auth-notice-text">
          Faça login ou cadastre-se para prosseguir com o agendamento do seu horário.
        </p>

        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${authMode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setAuthFeedback('');
              setAuthMode('login');
            }}
          >
            Login
          </button>
          <button
            type="button"
            className={`auth-tab ${authMode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setAuthFeedback('');
              setAuthMode('register');
            }}
          >
            Cadastrar
          </button>
        </div>

        <form onSubmit={handleAuthSubmit} className="modal-form">
          {authFeedback && (
            <div role="alert" style={inlineErrorBoxStyle}>
              {authFeedback}
            </div>
          )}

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
                  onClick={() => {
                    setAuthFeedback('');
                    setAuthMode('register');
                  }}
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
                  onClick={() => {
                    setAuthFeedback('');
                    setAuthMode('login');
                  }}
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
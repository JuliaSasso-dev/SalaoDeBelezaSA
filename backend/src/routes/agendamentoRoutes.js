import express from 'express';
import { Op } from 'sequelize';
import sequelize from '../config/database.js';
import Agendamento from '../models/agendamento.model.js';
import Cliente from '../models/cliente.model.js';
import { requireAuth } from '../utils/auth.js';

const router = express.Router();
router.use(requireAuth);

const spFormatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function formatInSaoPaulo(dateObj) {
  const [data, hora] = spFormatter.format(dateObj).split(' ');
  return { data, hora };
}

function toUtcDate(data, hora) {
  return new Date(`${data}T${hora}:00-03:00`);
}

function formatAgendamento(row, fallbackEmail = '') {
  const { data, hora } = formatInSaoPaulo(new Date(row.dataHora));
  return {
    id: row.id,
    email: row.cliente?.email || fallbackEmail,
    servico: row.servico,
    profissional: row.profissional,
    data,
    hora,
    dataHora: new Date(row.dataHora).toISOString(),
    status: row.status,
    clienteId: row.clienteId,
  };
}

function timeToMinutes(timeStr) {
  if (!timeStr || !timeStr.includes(':')) return NaN;
  const [h, m] = timeStr.split(':').map((n) => parseInt(n, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return NaN;
  return h * 60 + m;
}

function getTodayAndMaxInSP() {
  const { data: todayStr } = formatInSaoPaulo(new Date());
  const [y, m, d] = todayStr.split('-').map(Number);
  const today = new Date(y, m - 1, d);
  const targetMonth = today.getMonth() + 9;
  const lastDay = new Date(today.getFullYear(), targetMonth + 1, 0).getDate();
  const maxDate = new Date(today.getFullYear(), targetMonth, Math.min(today.getDate(), lastDay));
  return { today, maxDate };
}

function getDaysUntil(dateObj) {
  const { data: todayStr } = formatInSaoPaulo(new Date());
  const { data: targetStr } = formatInSaoPaulo(new Date(dateObj));
  const today = new Date(`${todayStr}T00:00:00Z`);
  const target = new Date(`${targetStr}T00:00:00Z`);
  return Math.ceil((target - today) / (1000 * 60 * 60 * 24));
}

function validateItem(item) {
  const { servico, profissional, data, hora } = item || {};
  if (!servico || !profissional || !data || !hora) {
    return 'Serviço, profissional, data e horário são obrigatórios.';
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || !/^\d{2}:\d{2}$/.test(hora)) {
    return `Formato de data ou horário inválido para "${servico}".`;
  }

  const [year, month, day] = data.split('-').map(Number);
  if (year < 2024) {
    return `No serviço "${servico}", insira uma data válida (a partir de 2024).`;
  }

  const selectedDate = new Date(year, month - 1, day);
  if (
    selectedDate.getFullYear() !== year ||
    selectedDate.getMonth() !== month - 1 ||
    selectedDate.getDate() !== day
  ) {
    return `Data inválida para "${servico}".`;
  }

  const { today, maxDate } = getTodayAndMaxInSP();
  if (selectedDate < today) {
    return `No serviço "${servico}", não é permitido agendar para datas que já passaram.`;
  }
  if (selectedDate > maxDate) {
    return `No serviço "${servico}", só é permitido agendar com até 9 meses de antecedência.`;
  }

  const [hour, minute] = hora.split(':').map(Number);
  if (hour < 9 || hour > 19 || (hour === 19 && minute > 0) || minute < 0 || minute > 59) {
    return `No serviço "${servico}", só é permitido agendar entre 09:00 e 19:00.`;
  }

  const utcDate = toUtcDate(data, hora);
  if (Number.isNaN(utcDate.getTime())) {
    return `Data/horário inválido para "${servico}".`;
  }

  return null;
}

async function validateConflicts(clienteId, items, ignoreId = null) {
  const MIN_GAP_MINUTES = 60;

  for (let i = 0; i < items.length; i++) {
    const a = items[i];
    const minA = timeToMinutes(a.hora);
    for (let j = i + 1; j < items.length; j++) {
      const b = items[j];
      if (a.data === b.data && Math.abs(minA - timeToMinutes(b.hora)) < MIN_GAP_MINUTES) {
        return `No mesmo dia, os serviços "${a.servico}" (${a.hora}) e "${b.servico}" (${b.hora}) precisam ter pelo menos 1 hora de diferença.`;
      }
    }
  }

  const existingClientApps = await Agendamento.findAll({
    where: {
      clienteId,
      status: 'agendado',
      ...(ignoreId ? { id: { [Op.ne]: ignoreId } } : {}),
    },
  });

  for (const item of items) {
    const minNew = timeToMinutes(item.hora);
    for (const existing of existingClientApps) {
      const ex = formatInSaoPaulo(new Date(existing.dataHora));
      if (ex.data === item.data && Math.abs(minNew - timeToMinutes(ex.hora)) < MIN_GAP_MINUTES) {
        return `Você já possui o serviço "${existing.servico}" às ${ex.hora} nesse dia. Deixe pelo menos 1 hora de diferença entre os atendimentos.`;
      }
    }

    if (item.profissional !== 'Sem preferência') {
      const profConflict = await Agendamento.findOne({
        where: {
          profissional: item.profissional,
          dataHora: toUtcDate(item.data, item.hora),
          status: 'agendado',
          ...(ignoreId ? { id: { [Op.ne]: ignoreId } } : {}),
        },
      });
      if (profConflict) {
        return `Já existe um agendamento com "${item.profissional}" nesse dia às ${item.hora}. Escolha outro horário ou profissional.`;
      }
    }
  }

  return null;
}

router.get('/', async (req, res) => {
  try {
    const rows = await Agendamento.findAll({
      where: { clienteId: req.user.id, status: 'agendado' },
      include: [{ model: Cliente, as: 'cliente', attributes: ['id', 'email'] }],
      order: [['dataHora', 'ASC']],
    });
    return res.json({ agendamentos: rows.map((r) => formatAgendamento(r, req.user.email)) });
  } catch (err) {
    console.error('Erro ao listar agendamentos:', err);
    return res.status(500).json({ error: 'Erro ao carregar agendamentos.' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { telefone, itens, servico, profissional, data, hora } = req.body;
    const items = Array.isArray(itens) && itens.length > 0
      ? itens
      : servico || profissional || data || hora
        ? [{ servico, profissional, data, hora }]
        : [];

    if (items.length === 0) {
      return res.status(400).json({ error: 'Selecione pelo menos um serviço para agendar.' });
    }

    for (const item of items) {
      const errMsg = validateItem(item);
      if (errMsg) return res.status(400).json({ error: errMsg });
    }

    const conflictErr = await validateConflicts(req.user.id, items);
    if (conflictErr) {
      return res.status(409).json({ error: conflictErr });
    }

    const created = await sequelize.transaction(async (transaction) => {
      if (telefone) {
        await Cliente.update(
          { telefone: String(telefone).trim() },
          { where: { id: req.user.id }, transaction }
        );
      }

      const results = [];
      for (const item of items) {
        const row = await Agendamento.create(
          {
            servico: item.servico,
            profissional: item.profissional,
            dataHora: toUtcDate(item.data, item.hora),
            status: 'agendado',
            clienteId: req.user.id,
          },
          { transaction }
        );
        results.push(formatAgendamento(row, req.user.email));
      }
      return results;
    });

    return res.status(201).json({ agendamentos: created });
  } catch (err) {
    if (err.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({
        error: 'Este profissional já possui agendamento nesse horário. Escolha outro horário ou profissional.',
      });
    }
    console.error('Erro ao criar agendamento:', err);
    return res.status(500).json({ error: 'Erro interno ao salvar agendamento.' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const app = await Agendamento.findByPk(req.params.id);
    if (!app) {
      return res.status(404).json({ error: 'Agendamento não encontrado.' });
    }
    if (app.clienteId !== req.user.id) {
      return res.status(403).json({ error: 'Sem permissão para alterar este agendamento.' });
    }
    if (app.status !== 'agendado') {
      return res.status(400).json({ error: 'Apenas agendamentos ativos podem ser alterados.' });
    }
    if (getDaysUntil(app.dataHora) < 3) {
      return res.status(400).json({
        error: 'Não é possível alterar este agendamento pois falta menos de 3 dias para a data marcada.',
      });
    }

    const { servico, profissional, data, hora, telefone } = req.body;
    const item = { servico, profissional, data, hora };
    const errMsg = validateItem(item);
    if (errMsg) return res.status(400).json({ error: errMsg });

    const conflictErr = await validateConflicts(req.user.id, [item], app.id);
    if (conflictErr) {
      return res.status(409).json({ error: conflictErr });
    }

    if (telefone) {
      await Cliente.update({ telefone: String(telefone).trim() }, { where: { id: req.user.id } });
    }

    await app.update({
      servico: item.servico,
      profissional: item.profissional,
      dataHora: toUtcDate(item.data, item.hora),
    });

    return res.json({ agendamento: formatAgendamento(app, req.user.email) });
  } catch (err) {
    if (err.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({
        error: 'Este profissional já possui agendamento nesse horário.',
      });
    }
    console.error('Erro ao atualizar agendamento:', err);
    return res.status(500).json({ error: 'Erro interno ao atualizar agendamento.' });
  }
});

router.patch('/:id/status', async (req, res) => {
  try {
    const app = await Agendamento.findByPk(req.params.id);
    if (!app) {
      return res.status(404).json({ error: 'Agendamento não encontrado.' });
    }
    if (app.clienteId !== req.user.id) {
      return res.status(403).json({ error: 'Sem permissão para alterar este agendamento.' });
    }

    const { status } = req.body;
    if (!['cancelado', 'concluido'].includes(status)) {
      return res.status(400).json({ error: 'Status inválido.' });
    }
    if (status === 'cancelado' && getDaysUntil(app.dataHora) < 3) {
      return res.status(400).json({
        error: 'Não é possível cancelar este agendamento pois falta menos de 3 dias para a data marcada.',
      });
    }

    await app.update({ status });
    return res.json({ agendamento: formatAgendamento(app, req.user.email) });
  } catch (err) {
    console.error('Erro ao atualizar status:', err);
    return res.status(500).json({ error: 'Erro interno ao atualizar status.' });
  }
});

export default router;

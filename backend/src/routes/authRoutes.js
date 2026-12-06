import express from 'express';
import Cliente from '../models/cliente.model.js';
import { hashPassword, verifyPassword, signToken, requireAuth } from '../utils/auth.js';

const router = express.Router();

function sanitizeUser(cliente) {
  return {
    id: cliente.id,
    nome: cliente.nome,
    email: cliente.email,
    telefone: cliente.telefone || '',
    tipoPerfil: cliente.tipoPerfil,
  };
}

router.post('/register', async (req, res) => {
  try {
    const { nome, email, senha, password } = req.body;
    const rawPassword = senha ?? password ?? '';
    const normalizedEmail = (email || '').trim().toLowerCase();
    const trimmedName = (nome || '').trim();

    if (!trimmedName) {
      return res.status(400).json({ error: 'Informe seu nome completo.' });
    }

    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      return res.status(400).json({ error: 'Informe um e-mail válido.' });
    }

    if (String(rawPassword).length < 3) {
      return res.status(400).json({ error: 'A senha deve ter pelo menos 3 caracteres.' });
    }

    const existing = await Cliente.findOne({ where: { email: normalizedEmail } });
    if (existing) {
      return res.status(409).json({
        error: 'Este e-mail já está cadastrado. Alterne para a aba de Login.',
      });
    }

    const cliente = await Cliente.create({
      nome: trimmedName,
      email: normalizedEmail,
      senhaHash: hashPassword(rawPassword),
      tipoPerfil: 'cliente',
    });

    const user = sanitizeUser(cliente);
    const token = signToken(user);
    return res.status(201).json({ token, user });
  } catch (err) {
    console.error('Erro no cadastro:', err);
    return res.status(500).json({ error: 'Erro interno ao cadastrar usuário.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, senha, password } = req.body;
    const rawPassword = senha ?? password ?? '';
    const normalizedEmail = (email || '').trim().toLowerCase();

    const cliente = await Cliente.findOne({ where: { email: normalizedEmail } });
    if (!cliente || !verifyPassword(rawPassword, cliente.senhaHash)) {
      return res.status(401).json({
        error: 'Conta não encontrada ou senha incorreta. Cadastre-se antes de fazer login.',
      });
    }

    const user = sanitizeUser(cliente);
    const token = signToken(user);
    return res.json({ token, user });
  } catch (err) {
    console.error('Erro no login:', err);
    return res.status(500).json({ error: 'Erro interno ao realizar login.' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  try {
    const cliente = await Cliente.findByPk(req.user.id);
    if (!cliente) {
      return res.status(401).json({ error: 'Usuário não encontrado.' });
    }
    return res.json({ user: sanitizeUser(cliente) });
  } catch (err) {
    console.error('Erro ao buscar usuário:', err);
    return res.status(500).json({ error: 'Erro interno ao validar sessão.' });
  }
});

export default router;

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import sequelize, { ensureDatabaseExists } from './src/config/database.js';
import Cliente from './src/models/cliente.model.js';
import './src/models/agendamento.model.js';
import { hashPassword } from './src/utils/auth.js';

import authRoutes from './src/routes/authRoutes.js';
import servicoRoutes from './src/routes/servicoRoutes.js';
import profissionalRoutes from './src/routes/profissionalRoutes.js';
import agendamentoRoutes from './src/routes/agendamentoRoutes.js';

const app = express();

app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/servicos', servicoRoutes);
app.use('/api/profissionais', profissionalRoutes);
app.use('/api/agendamentos', agendamentoRoutes);

const PORT = process.env.PORT || 3000;

async function seedDemoUser() {
  await Cliente.findOrCreate({
    where: { email: 'maria@gmail.com' },
    defaults: {
      nome: 'Maria Silva',
      email: 'maria@gmail.com',
      senhaHash: hashPassword('123'),
      tipoPerfil: 'cliente',
    },
  });
}

async function startServer() {
  try {
    await ensureDatabaseExists();
    await sequelize.sync({ alter: true });
    await seedDemoUser();
    console.log('Conexão com o banco de dados estabelecida e modelos sincronizados.');
    app.listen(PORT, () => {
      console.log(`Servidor rodando na porta ${PORT}`);
      console.log(`Acesse em: http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Erro ao conectar ou sincronizar o banco de dados:', error);
    process.exit(1);
  }
}

startServer();

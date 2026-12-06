import 'dotenv/config';
import { Sequelize } from 'sequelize';
import pg from 'pg';

const dbName = process.env.DB_NAME || 'salao_de_beleza';
const dbUser = process.env.DB_USER || 'postgres';
const dbPassword = String(process.env.DB_PASSWORD ?? 'postgres');
const dbHost = process.env.DB_HOST || 'localhost';
const dbPort = Number(process.env.DB_PORT || 5432);

export async function ensureDatabaseExists(retries = 5, delayMs = 2000) {
  if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
    throw new Error(`Nome de banco inválido: ${dbName}`);
  }

  for (let attempt = 1; attempt <= retries; attempt++) {
    const client = new pg.Client({
      user: dbUser,
      password: dbPassword,
      host: dbHost,
      port: dbPort,
      database: 'postgres',
    });

    try {
      await client.connect();
      const res = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
      if (res.rowCount === 0) {
        await client.query(`CREATE DATABASE "${dbName}"`);
        console.log(`Banco de dados "${dbName}" criado com sucesso!`);
      }
      return;
    } catch (err) {
      if (attempt === retries) {
        throw new Error(`Falha ao conectar no PostgreSQL (${dbHost}:${dbPort}): ${err.message}`);
      }
      console.warn(`Aguardando PostgreSQL (${attempt}/${retries})...`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    } finally {
      await client.end().catch(() => {});
    }
  }
}

const sequelize = new Sequelize(dbName, dbUser, dbPassword, {
  host: dbHost,
  port: dbPort,
  dialect: 'postgres',
  timezone: '+00:00',
  logging: false,
});

export default sequelize;

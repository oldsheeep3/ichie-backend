import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

export type DBConfig = {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
};

const DB: DBConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
  user: process.env.DB_USER || 'surechigai',
  password: process.env.DB_PASSWORD || 'surechigai',
  database: process.env.DB_NAME || 'surechigai',
};

export let pool: mysql.Pool;

export async function initDb(): Promise<void> {
  pool = mysql.createPool({
    host: DB.host,
    port: DB.port,
    user: DB.user,
    password: DB.password,
    database: DB.database,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });
}

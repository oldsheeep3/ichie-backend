"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.pool = void 0;
exports.initDb = initDb;
const promise_1 = __importDefault(require("mysql2/promise"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const DB = {
    host: process.env.DB_HOST || '127.0.0.1',
    port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
    user: process.env.DB_USER || 'surechigai',
    password: process.env.DB_PASSWORD || 'surechigai',
    database: process.env.DB_NAME || 'surechigai',
};
async function initDb() {
    exports.pool = promise_1.default.createPool({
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
//# sourceMappingURL=db.js.map
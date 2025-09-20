import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

export const pool = new Pool({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 10000
});

export async function getAllTodos() {
    const result = await pool.query("SELECT * FROM todos ORDER BY id DESC");
    return result.rows;
}

export async function getTodoById(id: string) {
    const result = await pool.query("SELECT * FROM todos WHERE id = $1", [id]);
    return result.rows[0];
}

export async function insertTodo(todo: { id: any; text: any; }) {
    if (todo.id) {
        const result = await pool.query(
            "INSERT INTO todos(id, text) VALUES($1, $2) ON CONFLICT (id) DO UPDATE SET text = $2 RETURNING *", 
            [todo.id, todo.text]
        );
        return result.rows[0];
    } else {
        const result = await pool.query("INSERT INTO todos(text) VALUES($1) RETURNING *", [todo.text]);
        return result.rows[0];
    }
}
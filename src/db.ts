import { Pool } from "pg"
import pg from "pg"
pg.types.setTypeParser(20, Number)
export const pool = new pg.Pool({connectionString: process.env.DATABASE_URL})

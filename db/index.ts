import { drizzle } from 'drizzle-orm/netlify-db'
import * as schema from './schema'

const connect = () => drizzle({ schema })
let database: ReturnType<typeof connect> | undefined

export const getDb = () => (database ??= connect())

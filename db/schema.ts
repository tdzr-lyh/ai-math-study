import { sqliteTable, text, integer, primaryKey } from "drizzle-orm/sqlite-core"

export const progress = sqliteTable("progress", {
  owner: text("owner").notNull(),
  field: text("field").notNull(),
  value: text("value").notNull(),
  changed: integer("changed").notNull()
}, t => [primaryKey({ columns: [t.owner, t.field] })])

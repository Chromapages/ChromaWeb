// Adapt Node SQLite to the subset of D1 used in local preview and contract tests.
export function sqliteD1(sqlite) {
  return {
    prepare(sql) {
      const statement = sqlite.prepare(sql);
      return {
        bind(...values) {
          const execute = () => ({ success: true, results: statement.all(...values) });
          return { execute, all: async () => execute(), first: async () => statement.get(...values) ?? null };
        },
      };
    },
    async batch(statements) {
      sqlite.exec("BEGIN");
      try {
        const results = statements.map((statement) => statement.execute());
        sqlite.exec("COMMIT");
        return results;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

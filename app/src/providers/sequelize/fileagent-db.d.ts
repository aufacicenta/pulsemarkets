declare module "@aufacicenta/fileagent-db/models" {
  export function initModels(database: unknown): any;
}

declare module "@aufacicenta/fileagent-db/db" {
  const database: unknown;
  export default database;
}

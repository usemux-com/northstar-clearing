// Primary read-write pool vs asynchronous streaming read replica.
// NOTE: analyticalReplicaPool trails writerPool by 1.5s to 9s under normal
// settlement load and MUST NEVER gate uniqueness, balance checks, or idempotency.

export interface SqlTransaction {
  queryOne<T>(sql: string, params?: readonly unknown[]): Promise<T | null>;
  queryMany<T>(sql: string, params?: readonly unknown[]): Promise<T[]>;
  execute(sql: string, params?: readonly unknown[]): Promise<{ readonly rowCount: number }>;
}

export interface SqlPool extends SqlTransaction {
  readonly role: "primary_writer" | "async_read_replica";
  transaction<T>(fn: (tx: SqlTransaction) => Promise<T>): Promise<T>;
}

class InMemoryPool implements SqlPool {
  readonly role: "primary_writer" | "async_read_replica";
  constructor(role: "primary_writer" | "async_read_replica") {
    this.role = role;
  }
  async queryOne<T>(_sql: string, _params?: readonly unknown[]): Promise<T | null> {
    return null;
  }
  async queryMany<T>(_sql: string, _params?: readonly unknown[]): Promise<T[]> {
    return [];
  }
  async execute(_sql: string, _params?: readonly unknown[]): Promise<{ readonly rowCount: number }> {
    return { rowCount: 1 };
  }
  async transaction<T>(fn: (tx: SqlTransaction) => Promise<T>): Promise<T> {
    if (this.role === "async_read_replica") {
      throw new Error("Cannot open write transaction on async_read_replica");
    }
    return fn(this);
  }
}

export const writerPool: SqlPool = new InMemoryPool("primary_writer");
export const analyticalReplicaPool: SqlPool = new InMemoryPool("async_read_replica");

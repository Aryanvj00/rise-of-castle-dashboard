import type { Profile } from './users.js';
import type { Account, AccountResult } from './claim.js';
import { transaction, scope, readDoc, writeDoc, type Kind } from './database.js';
export interface RunRecord {
  id: string;
  trigger: string;
  startedAt: string;
  finishedAt?: string;
  total: number;
  accountIds: string[];
  results: AccountResult[];
  error?: string;
}
interface History {
  runs: RunRecord[];
  last: Record<string, AccountResult>;
}
export interface Plan {
  revision: number;
  data: Record<string, unknown>;
}

export class Store {
  constructor(private readonly owner: Profile) {}
  private doc<T>(kind: Kind, empty: T, edit?: (data: T) => void) {
    return transaction(async (c) => {
      const id = this.owner.id;
      await scope(c, id);
      // Serialize mutations even before the first document exists.
      if (edit) await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [id + '/' + kind]);
      const data = await readDoc(c, id, kind, empty);
      if (edit) {
        edit(data);
        await writeDoc(c, id, kind, data);
      }
      return data;
    });
  }
  readAccounts() {
    return this.doc<Account[]>('accounts', []);
  }
  async updateAccounts(change: (accounts: Account[]) => void) {
    await this.doc<Account[]>('accounts', [], change);
  }
  readHistory() {
    return this.doc<History>('history', { runs: [], last: {} });
  }
  private async updateHistory(change: (h: History) => void) {
    await this.doc<History>('history', { runs: [], last: {} }, change);
  }
  recordResult(result: AccountResult) {
    return this.updateHistory((h) => {
      h.last[result.id] = result;
    });
  }
  recordRun(run: RunRecord) {
    return this.updateHistory((h) => {
      h.runs = [run, ...h.runs.filter((r) => r.id !== run.id)].slice(0, 30);
    });
  }
  forgetAccount(id: string) {
    return this.updateHistory((h) => {
      delete h.last[id];
    });
  }

  readPlan() {
    return this.doc<Plan>('plan', { revision: 0, data: {} });
  }
  async updatePlan(plan: Plan) {
    const stale = new Error('stale');
    try {
      const result = await this.doc<Plan>('plan', { revision: 0, data: {} }, (old) => {
        if (old.revision !== plan.revision) throw stale;
        old.revision++;
        old.data = plan.data;
      });
      return result.revision;
    } catch (e) {
      if (e === stale) return null;
      throw e;
    }
  }
}

const STATE_LOCK_NAME = 'biteclub_demo_state_v2';

export interface StateLockManager {
  request<T>(name: string, callback: () => T | PromiseLike<T>): Promise<T>;
}

export interface SerializedStateStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export async function withStateLock<T>(
  lockManager: StateLockManager | undefined,
  operation: () => T | Promise<T>
): Promise<T> {
  if (!lockManager) return operation();
  return lockManager.request(STATE_LOCK_NAME, operation);
}

export async function updateSerializedState<State, Value>(
  lockManager: StateLockManager | undefined,
  storage: SerializedStateStorage,
  storageKey: string,
  fallbackState: () => State,
  parse: (raw: string) => State | null,
  prepare: (state: State) => State,
  update: (state: State) =>
    { state: State; value: Value } | Promise<{ state: State; value: Value }>,
  commit: (state: State) => void
): Promise<Value | null> {
  const transact = async () => {
    let persistedState = fallbackState();
    try {
      const raw = storage.getItem(storageKey);
      const stored = raw ? parse(raw) : null;
      if (stored) persistedState = stored;
    } catch {
      return null;
    }

    const current = prepare(persistedState);
    const outcome = await update(current);
    if (outcome.state !== persistedState) {
      try {
        storage.setItem(storageKey, JSON.stringify(outcome.state));
      } catch {
        return null;
      }
      commit(outcome.state);
    }
    return outcome.value;
  };

  return withStateLock(lockManager, transact);
}

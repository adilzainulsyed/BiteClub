import { describe, expect, it } from 'vitest';
import { StateLockManager, updateSerializedState, withStateLock } from './stateLock';

class TestLockManager implements StateLockManager {
  private queue: Promise<unknown> = Promise.resolve();

  request<T>(_name: string, callback: () => T | PromiseLike<T>): Promise<T> {
    const operation = this.queue.then(callback);
    this.queue = operation.then(() => undefined, () => undefined);
    return operation;
  }
}

describe('cross-tab state lock', () => {
  it('serializes concurrent read-modify-write updates', async () => {
    const locks = new TestLockManager();
    const storage = {
      value: '0',
      getItem() {
        return this.value;
      },
      setItem(_key: string, value: string) {
        this.value = value;
      },
    };
    const increment = () => updateSerializedState(
      locks,
      storage,
      'test-state',
      () => 0,
      (raw) => {
        const parsed = Number(raw);
        return Number.isSafeInteger(parsed) ? parsed : null;
      },
      (state) => state,
      async (current) => {
        const next = current + 1;
        await Promise.resolve();
        return { state: next, value: next };
      },
      () => undefined
    );

    await Promise.all([increment(), increment()]);

    expect(storage.value).toBe('2');
  });

  it('keeps updates usable when Web Locks are unavailable', async () => {
    let value = 0;
    const increment = () => withStateLock(undefined, () => {
      value += 1;
    });

    await increment();

    expect(value).toBe(1);
  });
});

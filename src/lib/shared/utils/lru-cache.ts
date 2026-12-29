export class LRUCache<K, V> {
    private map = new Map<K, V>();

    /**
     * @param maxSize number of entries, the least recently used entry is removed when a new one does not fit
     * @param onEvict called with each entry that is removed because the cache is full
     */
    constructor(
        private maxSize = 100,
        private onEvict?: (key: K, value: V) => void
    ) {
        if (maxSize <= 0) {
            throw new Error("maxSize must be > 0");
        }
    }

    get(key: K): V | undefined {
        if (!this.map.has(key)) {
            return undefined;
        }

        const value = this.map.get(key)!;

        this.map.delete(key);
        this.map.set(key, value);

        return value;
    }

    set(key: K, value: V) {
        if (this.has(key)) {
            this.map.delete(key);
        } else if (this.size >= this.maxSize) {
            const oldestKey = this.map.keys().next().value;

            if (oldestKey === undefined) {
                throw new Error("LRUCache illegal state: oldestKey is undefined");
            }
            const oldestValue = this.map.get(oldestKey)!;
            this.map.delete(oldestKey);
            this.onEvict?.(oldestKey, oldestValue);
        }

        this.map.set(key, value);
    }

    getOrCreate(key: K, create: () => V): V {
        const cached = this.get(key);
        if (cached !== undefined) {
            return cached;
        }
        const value = create();
        this.set(key, value);
        return value;
    }

    has(key: K) {
        return this.map.has(key);
    }

    delete(key: K) {
        this.map.delete(key);
    }

    clear() {
        this.map.clear();
    }

    get size() {
        return this.map.size;
    }
}

/**
 * A deliberately small entity-component store. Entities are plain objects
 * whose optional fields are components; systems are functions that iterate
 * `world.with('a', 'b')`. Queries are cached and invalidated on structural
 * change, so adding systems and components later costs nothing up front.
 */
export class World<C extends object> {
  private nextId = 1;
  readonly entities: (Partial<C> & { id: number })[] = [];
  private cache = new Map<string, (Partial<C> & { id: number })[]>();
  private version = 0;

  spawn(components: Partial<C>): Partial<C> & { id: number } {
    const e = { id: this.nextId++, ...components } as Partial<C> & { id: number };
    this.entities.push(e);
    this.touch();
    return e;
  }

  remove(e: { id: number }) {
    const i = this.entities.findIndex((x) => x.id === e.id);
    if (i >= 0) {
      this.entities.splice(i, 1);
      this.touch();
    }
  }

  clear() {
    this.entities.length = 0;
    this.touch();
  }

  /** Call after adding/removing a component on an existing entity. */
  touch() {
    this.version++;
    this.cache.clear();
  }

  with<K extends keyof C>(...keys: K[]): (Partial<C> & Required<Pick<C, K>> & { id: number })[] {
    const k = keys.join('|');
    let list = this.cache.get(k);
    if (!list) {
      list = this.entities.filter((e) => keys.every((key) => (e as any)[key] !== undefined));
      this.cache.set(k, list);
    }
    return list as any;
  }
}

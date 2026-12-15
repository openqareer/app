/** У `@fastify/rate-limit` нет типов для внутреннего хранилища в памяти; оно подключается обычным импортом, чтобы попасть в сборку. */
declare module '@fastify/rate-limit/store/LocalStore.js' {
  interface LocalStoreInstance {
    incr(
      key: string,
      callback: (error: Error | null, result?: { current: number; ttl: number }) => void,
      timeWindow: number,
      max: number,
    ): void;
    child(routeOptions: unknown): LocalStoreInstance;
  }
  const LocalStore: new (
    continueExceeding?: boolean,
    exponentialBackoff?: boolean,
    cache?: number,
  ) => LocalStoreInstance;
  export default LocalStore;
}

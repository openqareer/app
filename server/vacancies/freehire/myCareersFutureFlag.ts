export const MYCAREERSFUTURE_SOURCE_ID = 'src-fh-mycareersfuture';

/** `OPENQAREER_MCF_PARTS=off` возвращает чтение всем списком с заменой среза. */
export const mcfPartsEnabled = (env: NodeJS.ProcessEnv = process.env): boolean =>
  env.OPENQAREER_MCF_PARTS?.trim() !== 'off';

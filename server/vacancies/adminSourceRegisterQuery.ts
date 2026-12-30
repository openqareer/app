import { z } from 'zod';

/** Что экран спрашивает у реестра площадок: поиск, фильтр и порядок считает сервер. */
export const registerQuerySchema = z.object({
  offset: z.coerce.number().int().min(0).default(0),
  q: z.string().trim().max(200).default(''),
  status: z.enum(['all', 'healthy', 'attention', 'unmeasured']).default('all'),
  sort: z.enum(['name', 'active', 'recent']).default('name'),
  direction: z.enum(['asc', 'desc']).default('asc'),
});

export type RegisterQuery = Omit<z.infer<typeof registerQuerySchema>, 'offset'>;

export const DEFAULT_REGISTER_QUERY: RegisterQuery = {
  q: '',
  status: 'all',
  sort: 'name',
  direction: 'asc',
};

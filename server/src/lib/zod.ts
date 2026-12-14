import { z } from 'zod'

/** Id do MongoDB (ObjectId) num parâmetro ou campo. */
export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Id inválido')

/** `{ id }` nos parâmetros da rota (ex.: /requests/:id). */
export const idParams = z.object({ id: objectId })

// O middleware requireAuth (middleware/auth.ts) coloca no pedido quem está autenticado.
export {}

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; emailVerified: boolean }
    }
  }
}

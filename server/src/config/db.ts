import mongoose from 'mongoose'

// Fica a true quando somos nós a fechar a ligação (fim do seed, Ctrl+C, paragem no Render),
// para não avisar de "ligação perdida" quando a ligação foi fechada de propósito.
let closing = false

/**
 * Liga ao MongoDB (Atlas) com o URI do .env.
 * Sem MONGODB_URI, a API arranca na mesma, sem base de dados, para que quem só
 * trabalha no frontend consiga correr o projeto. Devolve true se ficou ligada.
 */
export async function connectDatabase(uri: string | undefined): Promise<boolean> {
  if (!uri) {
    console.warn(
      'MONGODB_URI não está definido: a API arranca sem base de dados. Ver docs/mongodb-atlas.md',
    )
    return false
  }

  closing = false
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 })
  // Só depois da primeira ligação, para não avisar de uma ligação que nunca existiu.
  mongoose.connection.on('disconnected', () => {
    if (!closing) console.warn('MongoDB: ligação perdida')
  })
  mongoose.connection.on('reconnected', () => console.log('MongoDB: ligação reposta'))
  console.log(`Ligado ao MongoDB (base de dados "${mongoose.connection.name}")`)
  return true
}

export async function disconnectDatabase(): Promise<void> {
  closing = true
  await mongoose.disconnect()
}

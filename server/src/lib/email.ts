import { env, isProduction } from '../config/env.js'

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/**
 * Envia o email de confirmação (#10) pela API HTTP do Brevo, que aceita um remetente sem domínio
 * próprio no plano gratuito. Devolve se foi enviado: uma falha aqui não desfaz o registo, porque o
 * utilizador pode pedir outro email.
 *
 * Sem BREVO_API_KEY e EMAIL_FROM não envia nada; fora de produção escreve o link no terminal.
 */
export async function sendVerificationEmail(to: string, name: string, token: string) {
  const link = `${env.CLIENT_URL[0]}/confirmar-email?token=${token}`

  if (!env.BREVO_API_KEY || !env.EMAIL_FROM) {
    if (isProduction)
      console.warn('Email de confirmação não enviado: falta BREVO_API_KEY/EMAIL_FROM')
    else console.log(`Confirmação de ${to}: ${link}`)
    return false
  }

  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sender: { name: 'Campus Help', email: env.EMAIL_FROM },
        to: [{ email: to }],
        subject: 'Confirma o teu email no Campus Help',
        textContent: `Olá ${name},\n\nConfirma o teu email para publicares pedidos e ofereceres ajuda:\n${link}\n\nO link é válido durante 24 horas. Se não criaste esta conta, ignora este email.`,
        htmlContent: `<p>Olá ${escapeHtml(name)},</p><p>Confirma o teu email para publicares pedidos e ofereceres ajuda:</p><p><a href="${link}">Confirmar email</a></p><p>O link é válido durante 24 horas. Se não criaste esta conta, ignora este email.</p>`,
      }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) throw new Error(`Brevo respondeu ${res.status}`)
    return true
  } catch (err) {
    console.error('Erro ao enviar o email de confirmação:', err)
    return false
  }
}

import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { aoMudarAssinaturas, assinaturaDe } from '../services/assinaturas'

/** Assinatura da pessoa logada num público ('comprador' ou 'vendedor'); atualiza ao assinar/cancelar. */
export function useAssinatura(publico) {
  const { usuario } = useAuth()
  const [, setVersao] = useState(0)
  useEffect(() => aoMudarAssinaturas(() => setVersao((v) => v + 1)), [])
  return usuario ? assinaturaDe(usuario.email, publico) : null
}

// ── Declaração das tags especiais da plataforma Lasy ──────────────────────────
// A plataforma reconhece as tags <env_button> e <deploy_button> escritas no JSX
// e as transforma em botões funcionais (configurar chaves / publicar Edge
// Function). Como não são elementos HTML reais, declaramos elas aqui para o
// TypeScript aceitar o build sem reclamar. Aumentamos o namespace JSX tanto do
// React 19 (React.JSX) quanto o global, para cobrir qualquer configuração.

import type { ReactNode } from 'react'

type EnvButtonProps = {
  keys: string
  children?: ReactNode
}

type DeployButtonProps = {
  name: string
  verify_jwt?: string
  children?: ReactNode
}

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      env_button: EnvButtonProps
      deploy_button: DeployButtonProps
    }
  }
}

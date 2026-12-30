/// <reference types="vite/client" />

interface Window {
  nebulaChat?: import('../../shared/chat').ChatClient
}

declare module '*.module.css' {
  const classes: Record<string, string>
  export default classes
}

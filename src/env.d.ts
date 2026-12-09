/// <reference types="vite/client" />

declare module '*.css?dq' {
  const variants: { shadow: string; layered: string; plain: string };
  export default variants;
}

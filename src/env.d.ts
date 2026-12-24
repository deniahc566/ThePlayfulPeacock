/// <reference types="astro/client" />
declare module '*.svg?url' {
  const address: string;
  export default address;
}

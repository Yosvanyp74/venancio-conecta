declare module 'heic-decode' {
  interface Heic {
    width: number;
    height: number;
    data: Uint8ClampedArray;
  }
  interface HeicPage {
    width: number;
    height: number;
    decode(): Promise<Heic>;
  }
  function decode(input: { buffer: Uint8Array }): Promise<Heic>;
  namespace decode {
    /** Lee las dimensiones sin decodificar; hay que llamar a dispose() al terminar. */
    function all(input: { buffer: Uint8Array }): Promise<HeicPage[] & { dispose(): void }>;
  }
  export = decode;
}

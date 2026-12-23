declare module "zstd-codec" {
  export namespace ZstdCodec {
    type Simple = {
      compress(data: Uint8Array, level: number): Uint8Array;
      decompress(data: Uint8Array): Uint8Array;
    };
    function run(callback: (zstd: { Simple: new () => Simple }) => void): void;
  }
}

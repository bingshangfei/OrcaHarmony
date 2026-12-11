interface TweetNaClBoxKeyPair {
  publicKey: Uint8Array;
  secretKey: Uint8Array;
}

interface TweetNaClSecretBox {
  (message: Uint8Array, nonce: Uint8Array, key: Uint8Array): Uint8Array;
  open(box: Uint8Array, nonce: Uint8Array, key: Uint8Array): Uint8Array | null;
}

interface TweetNaClBox {
  before(publicKey: Uint8Array, secretKey: Uint8Array): Uint8Array;
  after(message: Uint8Array, nonce: Uint8Array, key: Uint8Array): Uint8Array;
  keyPair(): TweetNaClBoxKeyPair;
}

declare const nacl: {
  secretbox: TweetNaClSecretBox;
  box: TweetNaClBox;
};

export default nacl;

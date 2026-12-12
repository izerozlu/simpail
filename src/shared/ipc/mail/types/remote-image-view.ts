// One remote image of a message. `url` is the `https` address in the email,
// in normalized form. `dataUri` is a `data:image/<type>;base64,` URI with the
// image bytes.
export type RemoteImageView = Readonly<{
  url: string;
  dataUri: string;
}>;

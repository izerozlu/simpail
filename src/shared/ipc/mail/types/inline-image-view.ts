// One inline image of a message. The HTML body links it with `cid:<contentId>`.
// `dataUri` is a `data:image/<type>;base64,` URI with the image bytes.
export type InlineImageView = Readonly<{
  contentId: string;
  dataUri: string;
}>;

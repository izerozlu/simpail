/** Value object. One mailbox, such as `Ada <ada@example.com>`. */
export class EmailAddress {
  constructor(
    readonly name: string | null,
    readonly address: string,
  ) {}
}

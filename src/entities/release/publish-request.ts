/**
 * A publish at what the owner saw: the revision of one draft, or (for
 * several drafts released together) a signature of their revisions.
 */
export interface PublishRequest<Version = number> {
  revision: Version
  /** Idempotency key: the backend answers a repeat with the first release. */
  requestId: string
}

/**
 * The request to send now. A request whose answer never arrived (the network
 * dropped after sending it) is sent again with the same id, so the backend
 * cannot publish twice; a newer revision is a new request.
 */
export function toPublishRequest<Version = number>(
  unconfirmed: PublishRequest<Version> | null,
  revision: Version,
  createRequestId: () => string,
): PublishRequest<Version> {
  if (unconfirmed !== null && unconfirmed.revision === revision) {
    return unconfirmed
  }
  return { revision, requestId: createRequestId() }
}

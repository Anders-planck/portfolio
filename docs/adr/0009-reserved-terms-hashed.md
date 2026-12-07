# 0009 · Reserved terms are stored hashed and checked on the server

Status: accepted · 2026-11-24

Terms that must never be published (employer product/domain words) are stored in an internal Convex table as salted SHA-256 hashes of normalized tokens and n-grams (salt in env `RESERVED_TERMS_SALT`). They are writable by the owner, never readable back (the UI shows masked chips and a count). The check runs on the server at publish, on every locale, on alt text, slugs, SEO fields, media file names and metadata, and on AI output before it is stored.

Amended 2026-11-25 (ticket 15a): the hash is HMAC-SHA256 keyed by the salt (at least 32 bytes) over one normalized form per term; text is read in runs of up to four words, joined, so spacing and punctuation never hide a term (normalization in `convex/model/reserved/README.md`). Alt text is checked when it is saved too, since media are live data. A finding names the field and locale only, in editors as at publish. Changing the salt orphans the stored hashes; the owner enters the terms again.

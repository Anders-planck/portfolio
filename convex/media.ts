import { v } from 'convex/values'

import {
  action,
  internalAction,
  internalMutation,
  internalQuery,
  mutation,
  query,
} from './_generated/server'
import { localeValidator } from './model/content/locales'
import { readMediaStorageSettings } from './model/env'
import { altSaveOutcomeValidator, saveOwnerAlt } from './model/media/alts'
import { publishedCvValidator, readPublishedCv } from './model/media/cv'
import { mediaMimeValidator, uploadRequestValidator } from './model/media/files'
import { mediaLibraryValidator, readMediaLibrary } from './model/media/library'
import {
  deleteTrashedMedia,
  deleteUnusedMedia,
  mediaDeleteOutcomeValidator,
  readDeletedMedia,
  restoreDeletedMedia,
  stageReplacement as stageMediaReplacement,
  toShownFile,
} from './model/media/remove'
import { deleteStoredObject } from './model/media/storage'
import { replacingFileValidator } from './model/media/tables'
import {
  createSignedUpload,
  findMediaByUploadRequest,
  insertUploadedMediaOnce,
  recordStoredUpload,
  uploadCompletionValidator,
  uploadUrlOutcomeValidator,
} from './model/media/uploads'
import { requireOwner, requireOwnerInAction } from './model/owner'

/**
 * Media on R2 (README in `model/media/`). The CMS functions start with the
 * owner check (ADR 0005); the site reads only the published CV.
 */

/** CMS Media: every upload, its alt per locale and where it is used. */
export const listMedia = query({
  args: {},
  returns: mediaLibraryValidator,
  handler: async (ctx) => {
    await requireOwner(ctx)
    return readMediaLibrary(ctx)
  },
})

/** "Carica", step one: a presigned PUT for the checked file. */
export const createUploadUrl = action({
  args: uploadRequestValidator,
  returns: uploadUrlOutcomeValidator,
  handler: async (ctx, request) => {
    await requireOwnerInAction(ctx)
    return createSignedUpload(ctx, request, readMediaStorageSettings())
  },
})

/** "Carica", step two, after the PUT: checks the object and records it. */
export const completeUpload = action({
  args: uploadRequestValidator,
  returns: uploadCompletionValidator,
  handler: async (ctx, request) => {
    await requireOwnerInAction(ctx)
    return recordStoredUpload(ctx, request, readMediaStorageSettings())
  },
})

/** The owner's alt text of an image in one locale. */
export const saveAlt = mutation({
  args: { mediaId: v.id('media'), locale: localeValidator, alt: v.string() },
  returns: altSaveOutcomeValidator,
  handler: async (ctx, edit) => {
    await requireOwner(ctx)
    return saveOwnerAlt(ctx, edit, Date.now())
  },
})

/** The site's CV link (header, footer); null until one is published. */
export const getPublishedCv = query({
  args: {},
  returns: publishedCvValidator,
  handler: (ctx) => readPublishedCv(ctx),
})

export const findUploadedMedia = internalQuery({
  args: { requestId: v.string() },
  returns: v.union(v.id('media'), v.null()),
  handler: (ctx, { requestId }) => findMediaByUploadRequest(ctx, requestId),
})

export const recordUploadedMedia = internalMutation({
  args: {
    ...uploadRequestValidator.fields,
    mime: mediaMimeValidator,
    objectKey: v.string(),
  },
  returns: v.id('media'),
  handler: (ctx, upload) => insertUploadedMediaOnce(ctx, upload, Date.now()),
})

/** The media in the Cestino, latest deletion first. */
export const listDeletedMedia = query({
  args: {},
  returns: v.array(
    v.object({
      mediaId: v.id('media'),
      fileName: v.string(),
      deletedAt: v.number(),
    }),
  ),
  handler: async (ctx) => {
    await requireOwner(ctx)
    return (await readDeletedMedia(ctx)).map((media) => ({
      mediaId: media._id,
      fileName: toShownFile(media).fileName,
      deletedAt: media.deletedAt,
    }))
  },
})

/** «Elimina»: an unused media goes to the Cestino with its alts. */
export const deleteMedia = mutation({
  args: { mediaId: v.id('media') },
  returns: mediaDeleteOutcomeValidator,
  handler: async (ctx, { mediaId }) => {
    await requireOwner(ctx)
    return deleteUnusedMedia(ctx, mediaId, Date.now())
  },
})

/** Cestino «Ripristina» of a media: back in Media, alts and all. */
export const restoreMedia = mutation({
  args: { mediaId: v.id('media') },
  returns: v.union(
    v.object({ kind: v.literal('restored') }),
    v.object({ kind: v.literal('not-found') }),
  ),
  handler: async (ctx, { mediaId }) => {
    await requireOwner(ctx)
    return restoreDeletedMedia(ctx, mediaId, Date.now())
  },
})

/** Cestino «Elimina per sempre» of a media: file, row and alts go. */
export const deleteMediaForever = mutation({
  args: { mediaId: v.id('media') },
  returns: mediaDeleteOutcomeValidator,
  handler: async (ctx, { mediaId }) => {
    await requireOwner(ctx)
    return deleteTrashedMedia(ctx, mediaId, Date.now())
  },
})

export const stageReplacement = internalMutation({
  args: {
    mediaId: v.id('media'),
    file: replacingFileValidator,
  },
  returns: v.union(v.literal('staged'), v.literal('mismatch')),
  handler: (ctx, replacement) => stageMediaReplacement(ctx, replacement),
})

/** Drops a file no media shows any more from storage. */
export const deleteStoredFile = internalAction({
  args: { objectKey: v.string() },
  returns: v.null(),
  handler: async (_ctx, { objectKey }) => {
    const settings = readMediaStorageSettings()
    if (settings === null) {
      // A failed run shows in the deployment's logs: the object is left over.
      throw new Error(`No media storage settings: ${objectKey} stays in R2`)
    }
    await deleteStoredObject(settings, objectKey)
    return null
  },
})

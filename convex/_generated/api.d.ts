/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as activity from "../activity.js";
import type * as appearance from "../appearance.js";
import type * as auth from "../auth.js";
import type * as content from "../content.js";
import type * as crons from "../crons.js";
import type * as e2e from "../e2e.js";
import type * as history from "../history.js";
import type * as home from "../home.js";
import type * as media from "../media.js";
import type * as metrics from "../metrics.js";
import type * as model_activity_log from "../model/activity/log.js";
import type * as model_activity_tables from "../model/activity/tables.js";
import type * as model_appearance from "../model/appearance.js";
import type * as model_content_aireviewrule from "../model/content/aireviewrule.js";
import type * as model_content_aisectionrule from "../model/content/aisectionrule.js";
import type * as model_content_draftfindings from "../model/content/draftfindings.js";
import type * as model_content_drafts from "../model/content/drafts.js";
import type * as model_content_editable from "../model/content/editable.js";
import type * as model_content_hrefrule from "../model/content/hrefrule.js";
import type * as model_content_imageweightrule from "../model/content/imageweightrule.js";
import type * as model_content_limits from "../model/content/limits.js";
import type * as model_content_liveviolations from "../model/content/liveviolations.js";
import type * as model_content_localeedit from "../model/content/localeedit.js";
import type * as model_content_locales from "../model/content/locales.js";
import type * as model_content_localesread from "../model/content/localesread.js";
import type * as model_content_mediarule from "../model/content/mediarule.js";
import type * as model_content_milestone from "../model/content/milestone.js";
import type * as model_content_milestonedraft from "../model/content/milestonedraft.js";
import type * as model_content_milestoneorder from "../model/content/milestoneorder.js";
import type * as model_content_milestonerule from "../model/content/milestonerule.js";
import type * as model_content_numeralrule from "../model/content/numeralrule.js";
import type * as model_content_page from "../model/content/page.js";
import type * as model_content_pagedraft from "../model/content/pagedraft.js";
import type * as model_content_placeholderrule from "../model/content/placeholderrule.js";
import type * as model_content_pointers from "../model/content/pointers.js";
import type * as model_content_preview from "../model/content/preview.js";
import type * as model_content_profile from "../model/content/profile.js";
import type * as model_content_profiledraft from "../model/content/profiledraft.js";
import type * as model_content_project from "../model/content/project.js";
import type * as model_content_projectdraft from "../model/content/projectdraft.js";
import type * as model_content_prose from "../model/content/prose.js";
import type * as model_content_referencerule from "../model/content/referencerule.js";
import type * as model_content_releases from "../model/content/releases.js";
import type * as model_content_requests from "../model/content/requests.js";
import type * as model_content_reservedrule from "../model/content/reservedrule.js";
import type * as model_content_rollback from "../model/content/rollback.js";
import type * as model_content_rulecontext from "../model/content/rulecontext.js";
import type * as model_content_rules from "../model/content/rules.js";
import type * as model_content_scene from "../model/content/scene.js";
import type * as model_content_scenedraft from "../model/content/scenedraft.js";
import type * as model_content_scenerule from "../model/content/scenerule.js";
import type * as model_content_seed from "../model/content/seed.js";
import type * as model_content_snapshot from "../model/content/snapshot.js";
import type * as model_content_textfields from "../model/content/textfields.js";
import type * as model_content_translationrule from "../model/content/translationrule.js";
import type * as model_content_versions from "../model/content/versions.js";
import type * as model_env from "../model/env.js";
import type * as model_home_compose from "../model/home/compose.js";
import type * as model_home_limits from "../model/home/limits.js";
import type * as model_home_read from "../model/home/read.js";
import type * as model_home_sections from "../model/home/sections.js";
import type * as model_home_seed from "../model/home/seed.js";
import type * as model_home_sources from "../model/home/sources.js";
import type * as model_home_view from "../model/home/view.js";
import type * as model_loopback from "../model/loopback.js";
import type * as model_media_alts from "../model/media/alts.js";
import type * as model_media_cv from "../model/media/cv.js";
import type * as model_media_figures from "../model/media/figures.js";
import type * as model_media_files from "../model/media/files.js";
import type * as model_media_library from "../model/media/library.js";
import type * as model_media_references from "../model/media/references.js";
import type * as model_media_rulemedia from "../model/media/rulemedia.js";
import type * as model_media_storage from "../model/media/storage.js";
import type * as model_media_tables from "../model/media/tables.js";
import type * as model_media_uploads from "../model/media/uploads.js";
import type * as model_media_usage from "../model/media/usage.js";
import type * as model_media_variants from "../model/media/variants.js";
import type * as model_media_written from "../model/media/written.js";
import type * as model_metrics_adapters from "../model/metrics/adapters.js";
import type * as model_metrics_attempts from "../model/metrics/attempts.js";
import type * as model_metrics_checks from "../model/metrics/checks.js";
import type * as model_metrics_definitions from "../model/metrics/definitions.js";
import type * as model_metrics_format from "../model/metrics/format.js";
import type * as model_metrics_github from "../model/metrics/github.js";
import type * as model_metrics_http from "../model/metrics/http.js";
import type * as model_metrics_npm from "../model/metrics/npm.js";
import type * as model_metrics_numerals from "../model/metrics/numerals.js";
import type * as model_metrics_overview from "../model/metrics/overview.js";
import type * as model_metrics_readings from "../model/metrics/readings.js";
import type * as model_metrics_references from "../model/metrics/references.js";
import type * as model_metrics_refresh from "../model/metrics/refresh.js";
import type * as model_metrics_render from "../model/metrics/render.js";
import type * as model_metrics_renderable from "../model/metrics/renderable.js";
import type * as model_metrics_seed from "../model/metrics/seed.js";
import type * as model_metrics_sources from "../model/metrics/sources.js";
import type * as model_metrics_status from "../model/metrics/status.js";
import type * as model_metrics_tables from "../model/metrics/tables.js";
import type * as model_metrics_targets from "../model/metrics/targets.js";
import type * as model_notes_anchors from "../model/notes/anchors.js";
import type * as model_notes_cms from "../model/notes/cms.js";
import type * as model_notes_directive from "../model/notes/directive.js";
import type * as model_notes_drafts from "../model/notes/drafts.js";
import type * as model_notes_fields from "../model/notes/fields.js";
import type * as model_notes_firstpublication from "../model/notes/firstpublication.js";
import type * as model_notes_inline from "../model/notes/inline.js";
import type * as model_notes_links from "../model/notes/links.js";
import type * as model_notes_markdown from "../model/notes/markdown.js";
import type * as model_notes_noterule from "../model/notes/noterule.js";
import type * as model_notes_prose from "../model/notes/prose.js";
import type * as model_notes_publication from "../model/notes/publication.js";
import type * as model_notes_published from "../model/notes/published.js";
import type * as model_notes_render from "../model/notes/render.js";
import type * as model_notes_rendered from "../model/notes/rendered.js";
import type * as model_notes_seed from "../model/notes/seed.js";
import type * as model_notes_simpleblocks from "../model/notes/simpleblocks.js";
import type * as model_notes_slugclaims from "../model/notes/slugclaims.js";
import type * as model_notes_tables from "../model/notes/tables.js";
import type * as model_notes_views from "../model/notes/views.js";
import type * as model_owner from "../model/owner.js";
import type * as model_percorso_compose from "../model/percorso/compose.js";
import type * as model_percorso_limits from "../model/percorso/limits.js";
import type * as model_percorso_list from "../model/percorso/list.js";
import type * as model_percorso_read from "../model/percorso/read.js";
import type * as model_percorso_seed from "../model/percorso/seed.js";
import type * as model_percorso_swap from "../model/percorso/swap.js";
import type * as model_percorso_view from "../model/percorso/view.js";
import type * as model_projects_cms from "../model/projects/cms.js";
import type * as model_projects_compose from "../model/projects/compose.js";
import type * as model_projects_manage from "../model/projects/manage.js";
import type * as model_projects_pick from "../model/projects/pick.js";
import type * as model_projects_read from "../model/projects/read.js";
import type * as model_projects_seed from "../model/projects/seed.js";
import type * as model_projects_stablejson from "../model/projects/stablejson.js";
import type * as model_projects_view from "../model/projects/view.js";
import type * as model_publishing_diff from "../model/publishing/diff.js";
import type * as model_publishing_droplocales from "../model/publishing/droplocales.js";
import type * as model_publishing_history from "../model/publishing/history.js";
import type * as model_publishing_overview from "../model/publishing/overview.js";
import type * as model_publishing_pending from "../model/publishing/pending.js";
import type * as model_publishing_releaselist from "../model/publishing/releaselist.js";
import type * as model_publishing_restoredraft from "../model/publishing/restoredraft.js";
import type * as model_publishing_rollbackeffects from "../model/publishing/rollbackeffects.js";
import type * as model_publishing_rollbackpreview from "../model/publishing/rollbackpreview.js";
import type * as model_publishing_tables from "../model/publishing/tables.js";
import type * as model_publishing_title from "../model/publishing/title.js";
import type * as model_reserved_matcher from "../model/reserved/matcher.js";
import type * as model_reserved_normalize from "../model/reserved/normalize.js";
import type * as model_reserved_tables from "../model/reserved/tables.js";
import type * as model_reserved_terms from "../model/reserved/terms.js";
import type * as model_rules_apply from "../model/rules/apply.js";
import type * as model_rules_catalog from "../model/rules/catalog.js";
import type * as model_rules_overview from "../model/rules/overview.js";
import type * as model_rules_settings from "../model/rules/settings.js";
import type * as model_secret from "../model/secret.js";
import type * as model_sessions from "../model/sessions.js";
import type * as model_translations_document from "../model/translations/document.js";
import type * as model_translations_draftread from "../model/translations/draftread.js";
import type * as model_translations_fields from "../model/translations/fields.js";
import type * as model_translations_glossary from "../model/translations/glossary.js";
import type * as model_translations_marks from "../model/translations/marks.js";
import type * as model_translations_overview from "../model/translations/overview.js";
import type * as model_translations_review from "../model/translations/review.js";
import type * as model_translations_rows from "../model/translations/rows.js";
import type * as model_translations_save from "../model/translations/save.js";
import type * as model_translations_seed from "../model/translations/seed.js";
import type * as model_translations_status from "../model/translations/status.js";
import type * as model_translations_tables from "../model/translations/tables.js";
import type * as model_translations_textpath from "../model/translations/textpath.js";
import type * as model_translations_translationedit from "../model/translations/translationedit.js";
import type * as model_trash_movetotrash from "../model/trash/movetotrash.js";
import type * as model_trash_restore from "../model/trash/restore.js";
import type * as model_trash_tables from "../model/trash/tables.js";
import type * as model_users from "../model/users.js";
import type * as notes from "../notes.js";
import type * as overview from "../overview.js";
import type * as percorso from "../percorso.js";
import type * as projects from "../projects.js";
import type * as publishing from "../publishing.js";
import type * as rules from "../rules.js";
import type * as seed from "../seed.js";
import type * as sessions from "../sessions.js";
import type * as translations from "../translations.js";
import type * as trash from "../trash.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  activity: typeof activity;
  appearance: typeof appearance;
  auth: typeof auth;
  content: typeof content;
  crons: typeof crons;
  e2e: typeof e2e;
  history: typeof history;
  home: typeof home;
  media: typeof media;
  metrics: typeof metrics;
  "model/activity/log": typeof model_activity_log;
  "model/activity/tables": typeof model_activity_tables;
  "model/appearance": typeof model_appearance;
  "model/content/aireviewrule": typeof model_content_aireviewrule;
  "model/content/aisectionrule": typeof model_content_aisectionrule;
  "model/content/draftfindings": typeof model_content_draftfindings;
  "model/content/drafts": typeof model_content_drafts;
  "model/content/editable": typeof model_content_editable;
  "model/content/hrefrule": typeof model_content_hrefrule;
  "model/content/imageweightrule": typeof model_content_imageweightrule;
  "model/content/limits": typeof model_content_limits;
  "model/content/liveviolations": typeof model_content_liveviolations;
  "model/content/localeedit": typeof model_content_localeedit;
  "model/content/locales": typeof model_content_locales;
  "model/content/localesread": typeof model_content_localesread;
  "model/content/mediarule": typeof model_content_mediarule;
  "model/content/milestone": typeof model_content_milestone;
  "model/content/milestonedraft": typeof model_content_milestonedraft;
  "model/content/milestoneorder": typeof model_content_milestoneorder;
  "model/content/milestonerule": typeof model_content_milestonerule;
  "model/content/numeralrule": typeof model_content_numeralrule;
  "model/content/page": typeof model_content_page;
  "model/content/pagedraft": typeof model_content_pagedraft;
  "model/content/placeholderrule": typeof model_content_placeholderrule;
  "model/content/pointers": typeof model_content_pointers;
  "model/content/preview": typeof model_content_preview;
  "model/content/profile": typeof model_content_profile;
  "model/content/profiledraft": typeof model_content_profiledraft;
  "model/content/project": typeof model_content_project;
  "model/content/projectdraft": typeof model_content_projectdraft;
  "model/content/prose": typeof model_content_prose;
  "model/content/referencerule": typeof model_content_referencerule;
  "model/content/releases": typeof model_content_releases;
  "model/content/requests": typeof model_content_requests;
  "model/content/reservedrule": typeof model_content_reservedrule;
  "model/content/rollback": typeof model_content_rollback;
  "model/content/rulecontext": typeof model_content_rulecontext;
  "model/content/rules": typeof model_content_rules;
  "model/content/scene": typeof model_content_scene;
  "model/content/scenedraft": typeof model_content_scenedraft;
  "model/content/scenerule": typeof model_content_scenerule;
  "model/content/seed": typeof model_content_seed;
  "model/content/snapshot": typeof model_content_snapshot;
  "model/content/textfields": typeof model_content_textfields;
  "model/content/translationrule": typeof model_content_translationrule;
  "model/content/versions": typeof model_content_versions;
  "model/env": typeof model_env;
  "model/home/compose": typeof model_home_compose;
  "model/home/limits": typeof model_home_limits;
  "model/home/read": typeof model_home_read;
  "model/home/sections": typeof model_home_sections;
  "model/home/seed": typeof model_home_seed;
  "model/home/sources": typeof model_home_sources;
  "model/home/view": typeof model_home_view;
  "model/loopback": typeof model_loopback;
  "model/media/alts": typeof model_media_alts;
  "model/media/cv": typeof model_media_cv;
  "model/media/figures": typeof model_media_figures;
  "model/media/files": typeof model_media_files;
  "model/media/library": typeof model_media_library;
  "model/media/references": typeof model_media_references;
  "model/media/rulemedia": typeof model_media_rulemedia;
  "model/media/storage": typeof model_media_storage;
  "model/media/tables": typeof model_media_tables;
  "model/media/uploads": typeof model_media_uploads;
  "model/media/usage": typeof model_media_usage;
  "model/media/variants": typeof model_media_variants;
  "model/media/written": typeof model_media_written;
  "model/metrics/adapters": typeof model_metrics_adapters;
  "model/metrics/attempts": typeof model_metrics_attempts;
  "model/metrics/checks": typeof model_metrics_checks;
  "model/metrics/definitions": typeof model_metrics_definitions;
  "model/metrics/format": typeof model_metrics_format;
  "model/metrics/github": typeof model_metrics_github;
  "model/metrics/http": typeof model_metrics_http;
  "model/metrics/npm": typeof model_metrics_npm;
  "model/metrics/numerals": typeof model_metrics_numerals;
  "model/metrics/overview": typeof model_metrics_overview;
  "model/metrics/readings": typeof model_metrics_readings;
  "model/metrics/references": typeof model_metrics_references;
  "model/metrics/refresh": typeof model_metrics_refresh;
  "model/metrics/render": typeof model_metrics_render;
  "model/metrics/renderable": typeof model_metrics_renderable;
  "model/metrics/seed": typeof model_metrics_seed;
  "model/metrics/sources": typeof model_metrics_sources;
  "model/metrics/status": typeof model_metrics_status;
  "model/metrics/tables": typeof model_metrics_tables;
  "model/metrics/targets": typeof model_metrics_targets;
  "model/notes/anchors": typeof model_notes_anchors;
  "model/notes/cms": typeof model_notes_cms;
  "model/notes/directive": typeof model_notes_directive;
  "model/notes/drafts": typeof model_notes_drafts;
  "model/notes/fields": typeof model_notes_fields;
  "model/notes/firstpublication": typeof model_notes_firstpublication;
  "model/notes/inline": typeof model_notes_inline;
  "model/notes/links": typeof model_notes_links;
  "model/notes/markdown": typeof model_notes_markdown;
  "model/notes/noterule": typeof model_notes_noterule;
  "model/notes/prose": typeof model_notes_prose;
  "model/notes/publication": typeof model_notes_publication;
  "model/notes/published": typeof model_notes_published;
  "model/notes/render": typeof model_notes_render;
  "model/notes/rendered": typeof model_notes_rendered;
  "model/notes/seed": typeof model_notes_seed;
  "model/notes/simpleblocks": typeof model_notes_simpleblocks;
  "model/notes/slugclaims": typeof model_notes_slugclaims;
  "model/notes/tables": typeof model_notes_tables;
  "model/notes/views": typeof model_notes_views;
  "model/owner": typeof model_owner;
  "model/percorso/compose": typeof model_percorso_compose;
  "model/percorso/limits": typeof model_percorso_limits;
  "model/percorso/list": typeof model_percorso_list;
  "model/percorso/read": typeof model_percorso_read;
  "model/percorso/seed": typeof model_percorso_seed;
  "model/percorso/swap": typeof model_percorso_swap;
  "model/percorso/view": typeof model_percorso_view;
  "model/projects/cms": typeof model_projects_cms;
  "model/projects/compose": typeof model_projects_compose;
  "model/projects/manage": typeof model_projects_manage;
  "model/projects/pick": typeof model_projects_pick;
  "model/projects/read": typeof model_projects_read;
  "model/projects/seed": typeof model_projects_seed;
  "model/projects/stablejson": typeof model_projects_stablejson;
  "model/projects/view": typeof model_projects_view;
  "model/publishing/diff": typeof model_publishing_diff;
  "model/publishing/droplocales": typeof model_publishing_droplocales;
  "model/publishing/history": typeof model_publishing_history;
  "model/publishing/overview": typeof model_publishing_overview;
  "model/publishing/pending": typeof model_publishing_pending;
  "model/publishing/releaselist": typeof model_publishing_releaselist;
  "model/publishing/restoredraft": typeof model_publishing_restoredraft;
  "model/publishing/rollbackeffects": typeof model_publishing_rollbackeffects;
  "model/publishing/rollbackpreview": typeof model_publishing_rollbackpreview;
  "model/publishing/tables": typeof model_publishing_tables;
  "model/publishing/title": typeof model_publishing_title;
  "model/reserved/matcher": typeof model_reserved_matcher;
  "model/reserved/normalize": typeof model_reserved_normalize;
  "model/reserved/tables": typeof model_reserved_tables;
  "model/reserved/terms": typeof model_reserved_terms;
  "model/rules/apply": typeof model_rules_apply;
  "model/rules/catalog": typeof model_rules_catalog;
  "model/rules/overview": typeof model_rules_overview;
  "model/rules/settings": typeof model_rules_settings;
  "model/secret": typeof model_secret;
  "model/sessions": typeof model_sessions;
  "model/translations/document": typeof model_translations_document;
  "model/translations/draftread": typeof model_translations_draftread;
  "model/translations/fields": typeof model_translations_fields;
  "model/translations/glossary": typeof model_translations_glossary;
  "model/translations/marks": typeof model_translations_marks;
  "model/translations/overview": typeof model_translations_overview;
  "model/translations/review": typeof model_translations_review;
  "model/translations/rows": typeof model_translations_rows;
  "model/translations/save": typeof model_translations_save;
  "model/translations/seed": typeof model_translations_seed;
  "model/translations/status": typeof model_translations_status;
  "model/translations/tables": typeof model_translations_tables;
  "model/translations/textpath": typeof model_translations_textpath;
  "model/translations/translationedit": typeof model_translations_translationedit;
  "model/trash/movetotrash": typeof model_trash_movetotrash;
  "model/trash/restore": typeof model_trash_restore;
  "model/trash/tables": typeof model_trash_tables;
  "model/users": typeof model_users;
  notes: typeof notes;
  overview: typeof overview;
  percorso: typeof percorso;
  projects: typeof projects;
  publishing: typeof publishing;
  rules: typeof rules;
  seed: typeof seed;
  sessions: typeof sessions;
  translations: typeof translations;
  trash: typeof trash;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  auth: import("@convex-dev/auth/_generated/component.js").ComponentApi<"auth">;
  authGithub: import("@convex-dev/auth/components/github/_generated/component.js").ComponentApi<"authGithub">;
};

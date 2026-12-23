import { ScriptOnce } from '@tanstack/react-router'

import {
  STAGE_COUNTER_ATTRIBUTE,
  STAGE_COUNTER_DIGITS,
} from '../../shared/stage-progress/stage-counter'
import { ARRIVAL_END_ID } from './stage-arrival-link'
import { STAGE_PROGRESS_PROPERTY } from './to-css-following-share'

/**
 * Where TanStack's scroll restoration keeps each history entry's position (the
 * router's `storageKey`, which `react-router` does not export); the reload test
 * of `e2e/block-first-paint.spec.ts` fails if it moves.
 */
const SCROLL_STORAGE_KEY = 'tsr-scroll-restoration-v1_3'

/**
 * Goes where the page is going to be, the saved position after a reload or
 * Back and else the anchor, then marks that chapter (`data-here`): the last
 * whose top the viewport has reached, a few pixels short included, as sections
 * are laid out in whole pixels, and its entry in the chapter index. Writes the
 * Stage's progress there, as `toStageProgress` reads it, for the frame
 * `opening-frame-style.tsx` draws, and its whole percent to the header's
 * counter, as the drive will.
 */
const LAND = `(function(){
var saved;
try{if(performance.getEntriesByType('navigation')[0].type!=='navigate'){
var entry=JSON.parse(sessionStorage.getItem('${SCROLL_STORAGE_KEY}'))[history.state.__TSR_key];
saved=entry&&entry.window&&entry.window.scrollY}}catch(error){}
try{if(saved!==undefined)scrollTo(0,saved);
else if(location.hash){var anchor=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(anchor)anchor.scrollIntoView()}
}catch(error){}
var here;
document.querySelectorAll('section[data-arrival]').forEach(function(section){if(section.getBoundingClientRect().top<=4)here=section});
if(here){here.setAttribute('data-here','');
var indexEntry=document.querySelector('[data-index-chapter="'+here.id+'"]');if(indexEntry)indexEntry.setAttribute('data-here','')}
var stage=document.querySelector('[data-stage]');
if(stage){var box=stage.getBoundingClientRect(),travel=box.height-innerHeight;
var progress=travel>0?Math.min(1,Math.max(0,-box.top/travel)):0;
stage.style.setProperty('${STAGE_PROGRESS_PROPERTY}',String(progress));
var counter=document.querySelector('[${STAGE_COUNTER_ATTRIBUTE}]');
if(counter)counter.textContent=String(Math.round(progress*100)).padStart(${String(STAGE_COUNTER_DIGITS)},'0')+counter.textContent.slice(${String(STAGE_COUNTER_DIGITS)})}})()`

/**
 * Runs as the page is parsed, before the first paint: the server cannot know
 * where the page lands, so the CSS it renders for each chapter
 * (`opening-frame-style.tsx`, the `shift-*` variants) waits for this mark. The
 * browser would scroll only later, and the build leaves out TanStack's own
 * inline restoration.
 */
export function ArrivalScript() {
  return (
    <>
      <ScriptOnce>{LAND}</ScriptOnce>
      {/* What `stage-arrival-link.ts` waits for before the first paint. */}
      <template id={ARRIVAL_END_ID} />
    </>
  )
}

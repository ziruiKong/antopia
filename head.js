// The top of every conversation, a task's or a past session's, on one line: one capsule says who, where
// and what, another holds the views and what can be done. Where that is too narrow, the second goes below.
import { h } from './core.js?v=06a6512a7f'

export const head = ({ k, back = '', who, title, state = '', facts = [], tabs, acts = '', time = '' }) => h`<header class="hd0" data-k="hd${k}"><div class="hc0">${back}<div class="hc1"><span class="hd2">${who}</span>
    ${facts.filter(Boolean).length ? h`<p>${facts.filter(Boolean)}</p><i></i>` : ''}<h1 class="cut" title="${title}">${title}</h1></div>${state || time ? h`<div class="hc4">${state}${time ? h`<time class="num">${time}</time>` : ''}</div>` : ''}
    ${tabs || acts ? h`<div class="hc2">${tabs ? h`<nav class="hc3" aria-label="View">${tabs}</nav>` : ''}${tabs && acts ? h`<i></i>` : ''}${acts ? h`<div class="hd5">${acts}</div>` : ''}</div>` : ''}</div></header>`

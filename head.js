// The top of every conversation, a task's or a past session's: who and what on the left, the views
// on the right, on one line. Where that is too narrow, the views take a line of their own.
import { h } from './core.js?v=6fda234961'

export const head = ({ k, back = '', who, title, state = '', facts = [], tabs, acts = '', time = '' }) => h`<header class="hd0" data-k="hd${k}"><div class="hd1">${back}<span class="hd2">${who}</span>
    <div class="hd3"><h1><span class="cut" title="${title}">${title}</span>${state}</h1>${facts.filter(Boolean).length ? h`<p>${facts.filter(Boolean)}</p>` : ''}</div>
    ${tabs ? h`<nav class="glide under hd4" aria-label="View">${tabs}</nav>` : ''}${acts || time ? h`<div class="hd5">${time ? h`<time class="num">${time}</time>` : ''}${acts}</div>` : ''}</div></header>`

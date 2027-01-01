import { blockMessage, parseBlockInfo } from "./blockpage";

function $(id: string){ return document.getElementById(id)! as HTMLElement }

document.addEventListener('DOMContentLoaded', () => {
  const info = parseBlockInfo(location.search);

  if (info === null) {
    $('message').textContent = 'This page was blocked by OnlyTab.';
    return;
  }

  $('message').textContent = blockMessage(info);
  $('domain').textContent = info.domain;
  $('count').textContent = String(info.count);
});

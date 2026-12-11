(() => {
  'use strict';
  const endButton = document.getElementById('endStandbyCall');
  const incomingPanel = document.getElementById('standbyIncoming');
  if (!endButton || !incomingPanel) return;
  endButton.addEventListener('click', () => {
    const activeEndButton = document.getElementById('endCall');
    if (activeEndButton && !activeEndButton.disabled) {
      activeEndButton.click();
      incomingPanel.hidden = true;
      return;
    }
    incomingPanel.hidden = true;
    const status = document.getElementById('callStatus');
    const badge = document.getElementById('callBadge');
    if (status) status.textContent = 'Call ended';
    if (badge) {
      badge.textContent = 'Call ended';
      badge.className = 'status neutral';
    }
  });
})();
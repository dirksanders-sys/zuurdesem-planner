let timerInterval = null;
let endTime = null;

function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25, 0.5].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.25, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.21);
    });
  } catch (e) {
    // Ignore audio context errors on restricted browsers
  }
}

export async function startCountdown(label, minutes, onTick, onComplete) {
  stopCountdown();

  if ('Notification' in window && Notification.permission === 'default') {
    await Notification.requestPermission();
  }

  endTime = Date.now() + minutes * 60 * 1000;

  const update = () => {
    const remainingMs = endTime - Date.now();
    if (remainingMs <= 0) {
      stopCountdown();
      playBeep();
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Zuurdesem Planner', {
          body: `Tijd is om: ${label}`,
          icon: 'assets/icons/icon-192.png'
        });
      }
      if (onComplete) onComplete(label);
      return;
    }
    const totalSec = Math.ceil(remainingMs / 1000);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    onTick(label, `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`);
  };

  update();
  timerInterval = setInterval(update, 1000);
}

export function stopCountdown() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  endTime = null;
}

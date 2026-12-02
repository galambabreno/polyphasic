const MINUTES_IN_DAY = 24 * 60;
const wakeInput = document.querySelector('#wake-time');

function formatClock(totalMinutes) {
  const minuteOfDay = ((totalMinutes % MINUTES_IN_DAY) + MINUTES_IN_DAY) % MINUTES_IN_DAY;
  const hours = Math.floor(minuteOfDay / 60).toString().padStart(2, '0');
  const minutes = (minuteOfDay % 60).toString().padStart(2, '0');
  return `${hours}:${minutes}`;
}

function dayLabel(totalMinutes, wakeMinutes) {
  const dayOffset = Math.floor(totalMinutes / MINUTES_IN_DAY) - Math.floor(wakeMinutes / MINUTES_IN_DAY);
  return dayOffset > 0 ? `DIA +${dayOffset}` : '';
}

// Find the overlap between a relative-after-waking interval and clock-time rules.
function findWindow(start, end, windowStart, windowEnd, wakeMinutes) {
  const firstDay = Math.floor(start / MINUTES_IN_DAY);
  const lastDay = Math.floor(end / MINUTES_IN_DAY);

  for (let day = firstDay; day <= lastDay; day += 1) {
    const allowedStart = day * MINUTES_IN_DAY + windowStart;
    const allowedEnd = day * MINUTES_IN_DAY + windowEnd;
    const overlapStart = Math.max(start, allowedStart);
    const overlapEnd = Math.min(end, allowedEnd);
    if (overlapStart <= overlapEnd) {
      return { start: overlapStart, end: overlapEnd, wakeMinutes };
    }
  }
  return null;
}

function mealForClockTime(totalMinutes) {
  const minuteOfDay = ((totalMinutes % MINUTES_IN_DAY) + MINUTES_IN_DAY) % MINUTES_IN_DAY;
  if (minuteOfDay < 11 * 60) return 'Banana + Whey';
  if (minuteOfDay < 15 * 60) return 'Arroz + Frango/Atum';
  if (minuteOfDay < 17 * 60) return 'Banana + Whey';
  return 'Arroz + Frango/Atum';
}

function setResult(key, range, wakeMinutes) {
  const card = document.querySelector(`[data-item="${key}"]`);
  const time = card.querySelector('.result-time');
  const day = card.querySelector('.result-day');
  card.classList.remove('unavailable');
  day.textContent = '';
  if (!range) {
    card.classList.add('unavailable');
    time.textContent = 'Sem horário';
    day.textContent = 'fora das janelas definidas';
    return;
  }
  time.textContent = `${formatClock(range.start)} – ${formatClock(range.end)}`;
  day.textContent = dayLabel(range.start, wakeMinutes);
  if (key.startsWith('meal')) {
    card.querySelector('h3').textContent = mealForClockTime(range.start);
  }
}

function sortScheduleByTime(wakeMinutes) {
  const timeline = document.querySelector('#schedule');
  const cards = Array.from(timeline.querySelectorAll('.schedule-card'));

  cards.forEach((card) => {
    const rangeText = card.querySelector('.result-time').textContent;
    const match = rangeText.match(/^(\d{2}):(\d{2})/);

    if (!match) {
      card.dataset.sortTime = String(Number.MAX_SAFE_INTEGER);
      return;
    }

    const clockMinutes = Number(match[1]) * 60 + Number(match[2]);
    let sortMinutes = wakeMinutes + ((clockMinutes - (wakeMinutes % MINUTES_IN_DAY) + MINUTES_IN_DAY) % MINUTES_IN_DAY);

    const dayText = card.querySelector('.result-day').textContent;
    const dayMatch = dayText.match(/DIA \+(\d+)/);
    if (dayMatch) {
      sortMinutes += Number(dayMatch[1]) * MINUTES_IN_DAY;
    }

    card.dataset.sortTime = String(sortMinutes);
  });

  cards
    .sort((a, b) => Number(a.dataset.sortTime) - Number(b.dataset.sortTime))
    .forEach((card) => timeline.appendChild(card));
}

function updateSchedule() {
  if (!wakeInput.value) return;
  const [hours, minutes] = wakeInput.value.split(':').map(Number);
  const wakeMinutes = hours * 60 + minutes;

  const firstNap = findWindow(
    wakeMinutes + 3.5 * 60,
    wakeMinutes + 5 * 60,
    6 * 60,
    9 * 60,
    wakeMinutes,
  );
  const secondNap = findWindow(
    wakeMinutes + 10.5 * 60,
    wakeMinutes + 11.5 * 60,
    0,
    16 * 60,
    wakeMinutes,
  );
  const caffeine = {
    start: wakeMinutes + 1.5 * 60,
    end: wakeMinutes + 2 * 60,
    wakeMinutes,
  };
  const mealOffsets = [0, 5, 10, 15];
  const meals = mealOffsets.map((offset) => ({
    start: wakeMinutes + offset * 60,
    end: wakeMinutes + (offset + 1) * 60,
    wakeMinutes,
  }));

  setResult('nap1', firstNap, wakeMinutes);
  setResult('nap2', secondNap, wakeMinutes);
  setResult('caffeine', caffeine, wakeMinutes);
  meals.forEach((meal, index) => setResult(`meal${index + 1}`, meal, wakeMinutes));
  sortScheduleByTime(wakeMinutes);
  document.querySelector('#day-label').textContent = `DESPERTAR ÀS ${wakeInput.value}`;
}

wakeInput.addEventListener('input', updateSchedule);
updateSchedule();

import { catalog, checked, providers } from './catalog.ts';
import { render, post } from './dashboard.ts';
import { validateIntake, MAX_LINES } from './intake.ts';

const checkedDate = document.querySelector('time')!;
checkedDate.dateTime = checked;
checkedDate.textContent = new Date(checked).toLocaleDateString('en-GB', {
  dateStyle: 'long',
  timeZone: 'UTC',
});
const tasks = {
  chat: 'Chat',
  classification: 'Classification / extraction',
  summarisation: 'Summarisation',
  code: 'Code generation',
  rag: 'RAG / Q&A',
  agentic: 'Agentic / multi-step',
};
const quality = {
  frontier: 'Must stay frontier',
  'good-enough': 'Good enough is fine',
  cheapest: 'Cheapest that works',
};
const key = 'spendlens.manual.v1';
const form = document.querySelector('form')!;
const lines = document.getElementById('lines')!;
const status = document.getElementById('status')!;
const report = document.getElementById('report')!;
const add = document.querySelector<HTMLButtonElement>('#add')!;
const options = (entries: Record<string, string>) =>
  Object.entries(entries)
    .map(([v, label]) => '<option value="' + v + '">' + label + '</option>')
    .join('');
const defaults = {
  label: 'Support chat',
  provider: 'openai',
  modelId: 'gpt-6.2-sol',
  requests: '40000',
  inputTokens: '2000',
  outputTokens: '350',
  task: 'chat',
  requirement: 'good-enough',
  prefix: '0',
  batch: '0',
};
type Draft = Record<string, string>;
function drafts() {
  return Array.from(
    lines.children,
    (row) =>
      Object.fromEntries([
        ...Array.from(
          row.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input,select'),
          (el) => [el.name, el.value],
        ),
        ['inferred', (row as HTMLElement).dataset.inferred ?? ''],
      ]) as Draft,
  );
}
function save() {
  report.hidden = true;
  try {
    localStorage.setItem(key, JSON.stringify(drafts()));
    status.textContent = 'Draft saved in this browser.';
  } catch {
    status.textContent = 'Browser storage unavailable. Changes will be lost on reload.';
  }
}
function refresh() {
  add.disabled = lines.children.length >= MAX_LINES;
  Array.from(lines.children).forEach((row, i) => {
    row.querySelector('h2')!.textContent = 'Workload ' + (i + 1);
    row.querySelector('button')!.hidden = lines.children.length === 1;
  });
}
function append(data: Draft) {
  const inferred = (data.inferred || '').split(',');
  const row = document.createElement('article');
  const number = (field: string, label: string, max: number, min = 0) =>
    '<label>' +
    label +
    '<input type="number" required step="1" min="' +
    min +
    '" max="' +
    max +
    '" name="' +
    field +
    '"></label>';
  // Only constant labels and catalog entries enter markup. Stored inputs are assigned as values.
  row.innerHTML =
    '<div class="row"><h2></h2><small class="rate"></small><button type="button" class="quiet remove">Remove</button></div>' +
    '<div class="grid"><label>Workload name<input required maxlength="100" name="label"></label>' +
    '<label>Provider<select name="provider">' +
    options(providers) +
    '</select></label>' +
    '<label>Current model<select required name="modelId"></select></label>' +
    number('requests', 'Requests per month', 1e9, 1) +
    number('inputTokens', 'Input tokens / request', 64000) +
    number('outputTokens', 'Output tokens / request', 8192) +
    '<label>Task<select name="task">' +
    options(tasks) +
    '</select></label>' +
    '<label>Quality<select name="requirement">' +
    options(quality) +
    '</select></label>' +
    number('prefix', 'Repeated prefix (%)', 100) +
    number('batch', 'Can wait 24 hours (%)', 100) +
    '</div>';
  const provider = row.querySelector<HTMLSelectElement>('[name=provider]')!;
  const model = row.querySelector<HTMLSelectElement>('[name=modelId]')!;
  function populate() {
    model.innerHTML = options(
      Object.fromEntries(
        catalog.filter((m) => m.provider === provider.value).map((m) => [m.id, m.name]),
      ),
    );
  }
  for (const field of row.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input,select')) {
    if (field === model) populate();
    if (['batch', 'prefix'].includes(field.name)) field.setAttribute('step', 'any');
    if (inferred.includes(field.name) || (field === provider && inferred.includes('modelId'))) {
      const marker = document.createElement('small');
      marker.className = 'inferred';
      marker.textContent = 'Estimated';
      field.before(marker);
    }
    field.value = data[field.name] ?? '';
    if (field instanceof HTMLSelectElement && !field.value) throw Error('Invalid saved selection');
  }
  function showRates() {
    const price = catalog.find((m) => m.id === model.value)!.standard;
    row.querySelector('.rate')!.textContent =
      '$' + price.input + ' input · $' + price.output + ' output / 1M tokens';
  }
  showRates();
  row.oninput = (event) => {
    const field = event.target;
    if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement)) return;
    if (field === provider) populate();
    const edited = field === provider ? 'modelId' : field.name;
    row.dataset.inferred = (row.dataset.inferred ?? '')
      .split(',')
      .filter((key) => key !== edited)
      .join(',');
    if (edited === 'modelId') {
      showRates();
      for (const select of [provider, model]) select.parentElement?.querySelector('.inferred')?.remove();
    } else field.parentElement?.querySelector('.inferred')?.remove();
  };
  row.querySelector('button')!.onclick = () => {
    row.remove();
    refresh();
    save();
    add.focus();
  };
  row.dataset.inferred = data.inferred ?? '';
  lines.append(row);
  refresh();
}
try {
  const restored = JSON.parse(localStorage.getItem(key) ?? 'null');
  if (restored === null) {
    append(defaults);
    status.textContent = 'Sample workload · edit the figures to match your usage.';
  } else {
    if (!Array.isArray(restored) || !restored.length || restored.length > MAX_LINES) throw Error();
    restored.forEach(append);
    status.textContent = 'Saved draft restored.';
  }
} catch {
  lines.replaceChildren();
  append(defaults);
  status.textContent = 'Could not restore draft. Showing sample figures.';
}
form.oninput = save;
add.onclick = () => {
  if (add.disabled) return;
  append({ ...defaults, label: 'Task ' + (lines.children.length + 1) });
  lines.lastElementChild!.querySelector('input')!.focus();
  save();
};
document.getElementById('reset')!.onclick = () => {
  if (!confirm('Discard all workloads and restore the example?')) return;
  lines.replaceChildren();
  append(defaults);
  report.hidden = true;
  try {
    localStorage.removeItem(key);
    status.textContent = 'Cleared. Showing sample figures.';
  } catch {
    status.textContent = 'Unable to remove saved data.';
  }
};
form.onsubmit = (event) => {
  event.preventDefault();
  report.hidden = true;
  try {
    const raw = drafts().map((d) => ({
      ...d,
      requests: Number(d.requests),
      inputTokens: Number(d.inputTokens),
      outputTokens: Number(d.outputTokens),
      repeatedPrefixShare: Number(d.prefix) / 100,
      batchableShare: Number(d.batch) / 100,
      inferred: [],
    }));
    const workloads = validateIntake(
      { lines: raw },
      catalog.map((m) => m.id),
    ).map((l) => l.workload);
    render(report, workloads);
    status.textContent = 'Review model quality on representative examples before switching.';
    report.hidden = false;
    report.focus({ preventScroll: true });
    report.scrollIntoView({ block: 'start' });
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : 'Review the workload values.';
  }
};
const extract = document.querySelector<HTMLButtonElement>('#extract')!;
const description = document.querySelector<HTMLTextAreaElement>('#description')!;
const notice = document.getElementById('notice')!;
extract.onclick = async () => {
  if (!description.value.trim()) {
    notice.textContent = 'Describe a workload or use the manual editor.';
    description.focus();
    return;
  }
  const previous = JSON.stringify(drafts());
  extract.disabled = true;
  notice.textContent = 'Reading your description…';
  try {
    const payload = await post('intake', { description: description.value });
    const parsed = validateIntake(
      payload,
      catalog.map((m) => m.id),
    );
    if (JSON.stringify(drafts()) !== previous) throw Error('Your draft changed during extraction.');
    if (
      !confirm('Replace the current editor with ' + parsed.length + ' extracted workload(s) for review?')
    ) {
      notice.textContent = 'Draft unchanged.';
      return;
    }
    const next = parsed.map(({ workload: w, inferred }) => ({
      label: w.label,
      modelId: w.modelId,
      provider: catalog.find((m) => m.id === w.modelId)!.provider,
      task: w.task,
      requirement: w.requirement,
      requests: String(w.requests),
      inputTokens: String(w.inputTokens),
      outputTokens: String(w.outputTokens),
      prefix: String(Number((w.repeatedPrefixShare * 100).toPrecision(12))),
      batch: String(Number((w.batchableShare * 100).toPrecision(12))),
      inferred: inferred
        .map((f) => (f === 'batchableShare' ? 'batch' : f === 'repeatedPrefixShare' ? 'prefix' : f))
        .join(','),
    }));
    lines.replaceChildren();
    next.forEach(append);
    save();
    notice.textContent = 'Check estimated fields and edit any values before comparing costs.';
    lines.querySelector('input')?.focus();
  } catch (err) {
    notice.textContent =
      (err instanceof Error ? err.message : 'Cannot extract workload.') +
      ' Continue with manual entry below. Your draft is unchanged.';
  } finally {
    extract.disabled = false;
  }
};

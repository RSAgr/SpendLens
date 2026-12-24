import { catalog } from './catalog.ts';
import type { WorkloadLine } from './domain.ts';
import { optimizeWorkload } from './engine.ts';
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const usd = (n: number) => (n > 0 && n < 0.01 ? '<$0.01' : currency.format(n));
const name = (id: string) => catalog.find((m) => m.id === id)!.name;
const tiers = ['Unsupported', 'Basic', 'Capable', 'Frontier'];
function add<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, text = '', cls = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  if (cls) el.className = cls;
  parent.append(el);
  return el;
}
export async function post(path: string, data: unknown) {
  const response = await fetch('/api/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(16000),
  });
  if (!response.headers.get('content-type')?.includes('application/json'))
    throw Error('Service unavailable.');
  const result = await response.json();
  if (!response.ok) throw Error(result.error || 'Request failed.');
  return result;
}
export function render(report: HTMLElement, workloads: WorkloadLine[]) {
  const r = optimizeWorkload(workloads, catalog);
  report.replaceChildren();
  const saved = r.current - r.beforeCommitment;
  const low = saved < 50;
  const high = saved > 1000;
  add(report, 'small', 'MONTHLY ESTIMATE  /  USD', 'eyebrow');
  add(
    report,
    'h2',
    saved > 0 ? 'Save ' + usd(saved) + ' a month' : 'No operational savings found',
    'headline',
  );
  const stats = add(report, 'div', '', 'stats');
  for (const [label, n] of [
    ['Current / month', r.current],
    ['Optimised / month', r.beforeCommitment],
    ['Annual savings', saved * 12],
  ] as const)
    add(add(stats, 'div', label), 'strong', usd(n), 'stat');
  add(report, 'h3', 'Where savings come from');
  const chart = add(report, 'div', '', 'chart');
  for (const [lever, label] of [
    ['downgrade', 'Model change'],
    ['routing', 'Routing'],
    ['cache', 'Caching'],
    ['batch', 'Batch'],
  ] as const) {
    const value = r.reports.reduce((sum, line) => sum + line.savings[lever], 0);
    const row = add(chart, 'div', '', 'bar');
    add(row, 'span', label);
    const meter = add(row, 'progress');
    meter.max = saved || 1;
    meter.value = Math.max(0, value);
    meter.setAttribute('aria-label', label + ' contribution');
    add(row, 'strong', usd(value));
  }
  add(
    report,
    'p',
    'Each task uses one model plan. We then price repeat prefixes and delayed calls on the selected models, counting only additional savings.',
    'note',
  );
  const offer = add(report, 'div', '', high ? 'offer featured' : 'offer');
  add(
    offer,
    'h3',
    low
      ? 'Little room to cut costs at this volume'
      : high
        ? 'Talk to Meterline about committed capacity'
        : 'Optional committed capacity',
  );
  if (low)
    add(offer, 'p', 'Consider waiting for lower rates. You can request a price-drop alert below.');
  if (r.beforeCommitment > r.optimized)
    add(
      offer,
      'p',
      'A hypothetical 20% Meterline discount on eligible remaining spend saves another ' +
        usd(r.beforeCommitment - r.optimized) +
        '/month, bringing your estimate to ' +
        usd(r.optimized) +
        '. Excluded from the headline.',
    );
  if (high) {
    const jump = add(offer, 'button', 'Request a Meterline call');
    jump.type = 'button';
    jump.onclick = () => {
      intent.value = 'call';
      email.focus();
    };
  }
  r.reports.forEach((line, i) => {
    const block = add(report, 'div', '', 'breakdown');
    const w = workloads[i]!;
    add(block, 'h3', w.label);
    const plan = line.allocations
      .map(
        (a) => (line.allocations.length > 1 ? Math.round(a.share * 100) + '% ' : '') + name(a.modelId),
      )
      .join(' + ');
    add(
      block,
      'p',
      name(line.currentModelId) +
        ' (' +
        usd(line.current) +
        ') → ' +
        plan +
        ' (' +
        usd(line.beforeCommitment) +
        ')',
    );
    add(block, 'strong', usd(line.current - line.beforeCommitment) + ' saved per month');
    add(block, 'p', line.reason);
    if (line.routingPilot && line.strategy !== 'route')
      add(
        block,
        'p',
        'Separate pilot: send 30% of easy requests to ' +
          name(line.routingPilot.modelId) +
          ' to save ' +
          usd(line.routingPilot.monthlySavings) +
          ' at list rates. Excluded from the total.',
        'note',
      );
    const table = add(block, 'table');
    add(table, 'caption', 'Best qualifying models · before commitment');
    const head = add(add(table, 'thead'), 'tr');
    for (const title of ['Model', 'Monthly', 'Tier & trade-off']) add(head, 'th', title);
    const body = add(table, 'tbody');
    const current = catalog.find((m) => m.id === w.modelId)!;
    for (const option of line.alternatives) {
      const row = add(body, 'tr');
      const other = catalog.find((m) => m.id === option.modelId)!;
      const risk =
        other.id === current.id
          ? 'No migration'
          : option.tier < current.tiers[w.task]
            ? 'Lower tier, test accuracy'
            : other.provider !== current.provider
              ? 'New provider, review data policy'
              : 'Same provider, retest outputs';
      add(row, 'td', other.name);
      add(row, 'td', usd(option.estimatedMonthlyCost));
      add(row, 'td', tiers[option.tier] + ' · ' + risk);
    }
  });
  const share = add(report, 'div', '', 'breakdown');
  add(share, 'h3', 'Save or share this estimate');
  add(
    share,
    'p',
    'Creating a link or requesting email publishes models, token counts, volumes and savings to anyone with the link. Labels and contact details stay private.',
    'note',
  );
  const create = add(share, 'button', 'Create public link');
  const link = add(share, 'a', '', 'public-link');
  const form = add(share, 'form', '', 'contact');
  function field(label: string, type = 'text') {
    const input = add(add(form, 'label', label), 'input');
    input.type = type;
    input.maxLength = 100;
    return input;
  }
  const email = field('Email', 'email');
  email.required = true;
  email.maxLength = 254;
  const company = field('Company (optional)');
  const role = field('Role (optional)');
  const band = field('Monthly spend band (optional)');
  band.placeholder = 'e.g. $100–500';
  const intent = add(add(form, 'label', 'Request'), 'select');
  for (const [id, text] of [
    ['report', 'Email report only'],
    ['alerts', 'Tell me when prices drop'],
    ['call', 'Request a Meterline call'],
  ] as const)
    add(intent, 'option', text).value = id;
  intent.value = low ? 'alerts' : 'report';
  const submit = add(form, 'button', 'Email my public link');
  submit.type = 'submit';
  const feedback = add(share, 'p');
  feedback.setAttribute('role', 'status');
  let reportId = '';
  async function publish(deliver: boolean) {
    if (create.disabled || submit.disabled) return;
    create.disabled = submit.disabled = true;
    feedback.textContent = 'Saving…';
    try {
      if (!reportId) {
        const result = await post('reports', {
          lines: workloads.map((w) => ({ ...w, label: 'Workload', inferred: [] })),
        });
        reportId = result.id;
        link.href = result.url;
        link.textContent = result.url;
      }
      if (deliver) {
        await post('leads', {
          report: reportId,
          email: email.value.trim(),
          company: company.value,
          role: role.value,
          band: band.value,
          intent: intent.value,
        });
        feedback.textContent = 'Request saved. Your email was accepted for delivery.';
      } else {
        feedback.textContent = 'Public link ready.';
        link.focus();
      }
    } catch (err) {
      feedback.textContent = err instanceof Error ? err.message : 'Cannot save this report.';
    } finally {
      create.disabled = submit.disabled = false;
    }
  }
  create.onclick = () => publish(false);
  form.onsubmit = (e) => {
    e.preventDefault();
    void publish(true);
  };
}

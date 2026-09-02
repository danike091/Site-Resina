import { renderToString } from 'react-dom/server';
import { Calendar } from '@/components/ui/calendar';
import { RadialBarChart, RadialBar, PolarAngleAxis } from 'recharts';

const tests: { name: string; render: () => string }[] = [
  {
    name: 'Calendar (react-day-picker)',
    render: () => renderToString(<Calendar mode="single" selected={new Date()} />),
  },
  {
    name: 'RadialBarChart (recharts)',
    render: () =>
      renderToString(
        <RadialBarChart data={[{ name: 'a', value: 50 }]} innerRadius="50%" outerRadius="100%">
          <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} />
          <RadialBar background dataKey="value" />
        </RadialBarChart>
      ),
  },
];

let failed = false;
for (const t of tests) {
  try {
    const html = t.render();
    console.log(`OK  | ${t.name} (html ${html.length} chars)`);
  } catch (e: any) {
    failed = true;
    console.error(`ERR | ${t.name}: ${e?.message}`);
    if (e?.stack) console.error(e.stack.split('\n').slice(0, 8).join('\n'));
  }
}
if (failed) console.error('\n=> At least one component threw.');
else console.log('\n=> All isolated components rendered without throwing.');

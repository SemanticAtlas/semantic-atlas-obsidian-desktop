import { createInterface } from 'node:readline';

const mode = process.argv[2];
for await (const line of createInterface({ input: process.stdin })) {
	const request = JSON.parse(line);
	if (mode === '/invalid') {
		process.stdout.write('not json\n');
	} else if (request.type === 'init') {
		process.stdout.write(`${JSON.stringify({ id: request.id, type: 'ready', dims: 1024, maxTokens: 512, threads: 1 })}\n`);
	}
}

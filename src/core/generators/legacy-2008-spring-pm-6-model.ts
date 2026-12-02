export const documentCases = [
  {
    marker: '\\', start: 1, maxTitles: 50, maxLength: 255, heading: 'References',
    input: 'The program language includes C, COBOL, Java, etc\\Computer Journal\\. The feature of the Java language has been to have taken the idea of object-oriented\\Java Report\\. In other languages, the idea of object-oriented is being taken\\Computer Journal\\.',
  },
  {
    marker: '|', start: 3, maxTitles: 40, maxLength: 160, heading: 'References',
    input: 'The switch accepts several media types|Port Manual|. Before installation, read the layout|Setup Notes|. For the port limits, see the first guide|Port Manual|.',
  },
  {
    marker: '~', start: 5, maxTitles: 35, maxLength: 200, heading: 'References',
    input: 'The device starts in its idle state~State Guide~. Review the examples~Test Ledger~ and return to the initial state~State Guide~. A diagram is supplied~Wiring Notes~.',
  },
  {
    marker: '^', start: 7, maxTitles: 45, maxLength: 220, heading: 'References',
    input: 'The team prepared three summaries^Project Index^. This procedure follows the record layout^File Guide^. Run the same check again^Project Index^.',
  },
] as const;

export function markupExample(index: number) {
  const { marker, start, heading, input } = documentCases[index];
  const pieces = input.split(marker);
  const titles: string[] = [];
  let output = pieces[0];
  for (let cursor = 1; cursor < pieces.length; cursor += 2) {
    const title = pieces[cursor];
    let position = titles.indexOf(title);
    if (position < 0) { position = titles.length; titles.push(title); }
    output += '[' + (position + start) + ']' + pieces[cursor + 1];
  }
  return { input, output: output + '\n\n' + heading + '\n' +
    titles.map((title, position) => '[' + (position + start) + '] ' + title).join('\n') };
}

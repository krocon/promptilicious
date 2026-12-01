import { PdfPage } from '../../app/core/import/pdf-layout';

/**
 * Small real files for the import tests, all made from the same speech (an HTML page with a
 * heading, paragraphs and a list): Word, OpenDocument, RTF and the old Word format written by
 * `textutil -convert` of macOS, the PDF printed by Chrome (A5, justified, hyphenated, two pages).
 * Binary files as Base64.
 */

/** What every format has to give back (the list items come with or without a bullet). */
export const SPEECH_PARAGRAPHS = [
  'Rede zur Eröffnung',
  'Liebe Kolleginnen und Kollegen, schön, dass ihr heute alle gekommen seid. Wir haben in den vergangenen zwölf Monaten gemeinsam mehr erreicht, als wir uns am Anfang zugetraut hätten – und darüber möchte ich in den nächsten Minuten sprechen.',
  'Als wir im Januar angefangen haben, gab es nur eine Idee und einen ziemlich leeren Raum. Heute stehen hier vierzig Arbeitsplätze, eine Werkstatt und ein Teleprompter-Glas, das uns schon durch manche Aufzeichnung getragen hat. Das ist kein Zufall, sondern das Ergebnis von Geduld, Hartnäckigkeit und außergewöhnlich guter Zusammenarbeit.',
  'Drei Dinge sind mir dabei besonders wichtig:',
  'Wir hören einander zu.',
  'Wir sagen ehrlich, was nicht funktioniert.',
  'Wir feiern, was gelingt – „auch die kleinen Schritte“.',
  'Im kommenden Jahr wollen wir die Ein- und Ausgänge der Halle umbauen, die Geschwindigkeitsbegrenzung auf dem Hof durchsetzen und die Qualitätssicherungsmaßnahmen weiter ausbauen. Das wird anstrengend, aber ich bin überzeugt, dass wir auch das schaffen.',
  'Vielen Dank – und jetzt wünsche ich uns allen einen schönen Abend!',
] as const;

export const SPEECH_DOCX =
  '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';

export const SPEECH_ODT =
  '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';

export const SPEECH_RTF =
  'e1xydGYxXGFuc2lcYW5zaWNwZzEyNTJcY29jb2FydGYyOTA4Clxjb2NvYXRleHRzY2FsaW5nMFxjb2NvYXBsYXRmb3JtMHtcZm9udHRibFxmMFxmbmlsXGZjaGFyc2V0MCBHZW9yZ2lhLUJvbGQ7XGYxXGZuaWxcZmNoYXJzZXQwIEdlb3JnaWE7fQp7XGNvbG9ydGJsO1xyZWQyNTVcZ3JlZW4yNTVcYmx1ZTI1NTtccmVkMFxncmVlbjBcYmx1ZTA7fQp7XCpcZXhwYW5kZWRjb2xvcnRibDs7XGNzc3JnYlxjMFxjMFxjMDt9CntcKlxsaXN0dGFibGV7XGxpc3RcbGlzdHRlbXBsYXRlaWQxXGxpc3RoeWJyaWR7XGxpc3RsZXZlbFxsZXZlbG5mYzIzXGxldmVsbmZjbjIzXGxldmVsamMwXGxldmVsamNuMFxsZXZlbGZvbGxvdzBcbGV2ZWxzdGFydGF0MFxsZXZlbHNwYWNlMzYwXGxldmVsaW5kZW50MHtcKlxsZXZlbG1hcmtlciBce2Rpc2NcfX17XGxldmVsdGV4dFxsZXZlbHRlbXBsYXRlaWQxXCcwMVx1YzBcdTgyMjYgO317XGxldmVsbnVtYmVyczt9XGZpLTM2MFxsaTcyMFxsaW43MjAgfXtcbGlzdG5hbWUgO31cbGlzdGlkMX19CntcKlxsaXN0b3ZlcnJpZGV0YWJsZXtcbGlzdG92ZXJyaWRlXGxpc3RpZDFcbGlzdG92ZXJyaWRlY291bnQwXGxzMX19ClxkZWZ0YWI3MjAKXHBhcmRccGFyZGVmdGFiNzIwXHNhMzU3XHBhcmh5cGhlbmZhY3RvcjIwXHBhcnRpZ2h0ZW5mYWN0b3IwCgpcZjBcYlxmczUzXGZzbWlsbGkyNjY2NyBcY2YwIFxleHBuZDBcZXhwbmR0dzBca2VybmluZzAKXG91dGwwXHN0cm9rZXdpZHRoMCBcc3Ryb2tlYzIgUmVkZSB6dXIgRXJcJ2Y2ZmZudW5nXApccGFyZFxwYXJkZWZ0YWI3MjBcc2EyNjZccWpccGFyaHlwaGVuZmFjdG9yMjBccGFydGlnaHRlbmZhY3RvcjAKClxmMVxiMFxmczMyIFxjZjAgTGllYmUgS29sbGVnaW5uZW4gdW5kIEtvbGxlZ2VuLCBzY2hcJ2Y2biwgZGFzcyBpaHIgaGV1dGUgYWxsZSBnZWtvbW1lbiBzZWlkLiBXaXIgaGFiZW4gaW4gZGVuIHZlcmdhbmdlbmVuIHp3XCdmNmxmIE1vbmF0ZW4gZ2VtZWluc2FtIG1laHIgZXJyZWljaHQsIGFscyB3aXIgdW5zIGFtIEFuZmFuZyB6dWdldHJhdXQgaFwnZTR0dGVuIFwnOTYgdW5kIGRhclwnZmNiZXIgbVwnZjZjaHRlIGljaCBpbiBkZW4gblwnZTRjaHN0ZW4gTWludXRlbiBzcHJlY2hlbi5cCkFscyB3aXIgaW0gSmFudWFyIGFuZ2VmYW5nZW4gaGFiZW4sIGdhYiBlcyBudXIgZWluZSBJZGVlIHVuZCBlaW5lbiB6aWVtbGljaCBsZWVyZW4gUmF1bS4gSGV1dGUgc3RlaGVuIGhpZXIgdmllcnppZyBBcmJlaXRzcGxcJ2U0dHplLCBlaW5lIFdlcmtzdGF0dCB1bmQgZWluIFRlbGVwcm9tcHRlci1HbGFzLCBkYXMgdW5zIHNjaG9uIGR1cmNoIG1hbmNoZSBBdWZ6ZWljaG51bmcgZ2V0cmFnZW4gaGF0LiBEYXMgaXN0IGtlaW4gWnVmYWxsLCBzb25kZXJuIGRhcyBFcmdlYm5pcyB2b24gR2VkdWxkLCBIYXJ0blwnZTRja2lna2VpdCB1bmQgYXVcJ2RmZXJnZXdcJ2Y2aG5saWNoIGd1dGVyIFp1c2FtbWVuYXJiZWl0LlwKRHJlaSBEaW5nZSBzaW5kIG1pciBkYWJlaSBiZXNvbmRlcnMgd2ljaHRpZzpcClxwYXJkXHR4MjIwXHR4NzIwXHBhcmRlZnRhYjcyMFxsaTcyMFxmaS03MjBccWpccGFyaHlwaGVuZmFjdG9yMjBccGFydGlnaHRlbmZhY3RvcjAKXGxzMVxpbHZsMFxjZjAgXGtlcm5pbmcxXGV4cG5kMFxleHBuZHR3MCBcb3V0bDBcc3Ryb2tld2lkdGgwIHtcbGlzdHRleHQJXHVjMFx1ODIyNiAJfVxleHBuZDBcZXhwbmR0dzBca2VybmluZzAKXG91dGwwXHN0cm9rZXdpZHRoMCBcc3Ryb2tlYzIgV2lyIGhcJ2Y2cmVuIGVpbmFuZGVyIHp1LlwKXGxzMVxpbHZsMFxrZXJuaW5nMVxleHBuZDBcZXhwbmR0dzAgXG91dGwwXHN0cm9rZXdpZHRoMCB7XGxpc3R0ZXh0CVx1YzBcdTgyMjYgCX1cZXhwbmQwXGV4cG5kdHcwXGtlcm5pbmcwClxvdXRsMFxzdHJva2V3aWR0aDAgXHN0cm9rZWMyIFdpciBzYWdlbiBlaHJsaWNoLCB3YXMgbmljaHQgZnVua3Rpb25pZXJ0LlwKXGxzMVxpbHZsMFxrZXJuaW5nMVxleHBuZDBcZXhwbmR0dzAgXG91dGwwXHN0cm9rZXdpZHRoMCB7XGxpc3R0ZXh0CVx1YzBcdTgyMjYgCX1cZXhwbmQwXGV4cG5kdHcwXGtlcm5pbmcwClxvdXRsMFxzdHJva2V3aWR0aDAgXHN0cm9rZWMyIFdpciBmZWllcm4sIHdhcyBnZWxpbmd0IFwnOTYgXCc4NGF1Y2ggZGllIGtsZWluZW4gU2Nocml0dGVcJzkzLlwKXHBhcmRccGFyZGVmdGFiNzIwXHNhMjY2XHFqXHBhcmh5cGhlbmZhY3RvcjIwXHBhcnRpZ2h0ZW5mYWN0b3IwClxjZjAgSW0ga29tbWVuZGVuIEphaHIgd29sbGVuIHdpciBkaWUgRWluLSB1bmQgQXVzZ1wnZTRuZ2UgZGVyIEhhbGxlIHVtYmF1ZW4sIGRpZSBHZXNjaHdpbmRpZ2tlaXRzYmVncmVuenVuZyBhdWYgZGVtIEhvZiBkdXJjaHNldHplbiB1bmQgZGllIFF1YWxpdFwnZTR0c3NpY2hlcnVuZ3NtYVwnZGZuYWhtZW4gd2VpdGVyIGF1c2JhdWVuLiBEYXMgd2lyZCBhbnN0cmVuZ2VuZCwgYWJlciBpY2ggYmluIFwnZmNiZXJ6ZXVndCwgZGFzcyB3aXIgYXVjaCBkYXMgc2NoYWZmZW4uXApWaWVsZW4gRGFuayBcJzk2IHVuZCBqZXR6dCB3XCdmY25zY2hlIGljaCB1bnMgYWxsZW4gZWluZW4gc2NoXCdmNm5lbiBBYmVuZCFcCn0=';

/** Only the beginning of the old binary Word file – enough to recognise it. */
export const SPEECH_DOC_HEAD =
  '0M8R4KGxGuEAAAAAAAAAAAAAAAAAAAAAPgADAP7/CQAGAAAAAAAAAAAAAAABAAAAJAAAAAAAAAAAEAAAJgAAAAEAAAD+////AAAAACMAAAD///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////8=';

/** The pieces of text pdf.js reads from the PDF (`PdfJsReader`), coordinates rounded. */
export const SPEECH_PDF_PAGES: readonly PdfPage[] = [
  {
    height: 595,
    items: [
      { text: 'Rede zur Eröffnung', x: 57, y: 84.7, width: 202.6, height: 20 },
      { text: '', x: 57, y: 117.7, width: 0, height: 12 },
      {
        text: 'Liebe Kolleginnen und Kollegen, schön, dass ihr heute',
        x: 57,
        y: 117.7,
        width: 306,
        height: 12,
      },
      {
        text: 'alle gekommen seid. Wir haben in den vergangenen zwölf',
        x: 57,
        y: 134.2,
        width: 306,
        height: 12,
      },
      {
        text: 'Monaten gemeinsam mehr erreicht, als wir uns am An',
        x: 57,
        y: 151.5,
        width: 301.5,
        height: 12,
      },
      { text: '-', x: 358.5, y: 151.5, width: 4.5, height: 12 },
      { text: '', x: 57, y: 168, width: 0, height: 12 },
      {
        text: 'fang zugetraut hätten – und darüber möchte ich in den',
        x: 57,
        y: 168,
        width: 306,
        height: 12,
      },
      { text: 'nächsten Minuten sprechen.', x: 57, y: 185.2, width: 150.6, height: 12 },
      { text: '', x: 57, y: 211.5, width: 0, height: 12 },
      {
        text: 'Als wir im Januar angefangen haben, gab es nur eine Idee',
        x: 57,
        y: 211.5,
        width: 306,
        height: 12,
      },
      {
        text: 'und einen ziemlich leeren Raum. Heute stehen hier vier',
        x: 57,
        y: 228.7,
        width: 301.5,
        height: 12,
      },
      { text: '-', x: 358.5, y: 228.7, width: 4.5, height: 12 },
      { text: '', x: 57, y: 245.2, width: 0, height: 12 },
      {
        text: 'zig Arbeitsplätze, eine Werkstatt und ein Teleprompter-',
        x: 57,
        y: 245.2,
        width: 306,
        height: 12,
      },
      {
        text: 'Glas, das uns schon durch manche Aufzeichnung getra',
        x: 57,
        y: 262.5,
        width: 301.5,
        height: 12,
      },
      { text: '-', x: 358.5, y: 262.5, width: 4.5, height: 12 },
      { text: '', x: 57, y: 279, width: 0, height: 12 },
      {
        text: 'gen hat. Das ist kein Zufall, sondern das Ergebnis von Ge',
        x: 57,
        y: 279,
        width: 301.5,
        height: 12,
      },
      { text: '-', x: 358.5, y: 279, width: 4.5, height: 12 },
      { text: '', x: 57, y: 295.5, width: 0, height: 12 },
      { text: 'duld,', x: 57, y: 295.5, width: 27.4, height: 12 },
      { text: ' ', x: 84.4, y: 295.5, width: 19.8, height: 12 },
      { text: 'Hartnäckigkeit', x: 99.2, y: 295.5, width: 79.4, height: 12 },
      { text: ' ', x: 178.6, y: 295.5, width: 19.8, height: 12 },
      { text: 'und', x: 193.5, y: 295.5, width: 20.9, height: 12 },
      { text: ' ', x: 214.4, y: 295.5, width: 19.8, height: 12 },
      { text: 'außergewöhnlich', x: 229.3, y: 295.5, width: 90.9, height: 12 },
      { text: ' ', x: 320.2, y: 295.5, width: 19.8, height: 12 },
      { text: 'guter', x: 335.1, y: 295.5, width: 27.9, height: 12 },
      { text: 'Zusammenarbeit.', x: 57, y: 312.7, width: 93.8, height: 12 },
      { text: '', x: 57, y: 339, width: 0, height: 12 },
      {
        text: 'Drei Dinge sind mir dabei besonders wichtig:',
        x: 57,
        y: 339,
        width: 239.1,
        height: 12,
      },
      { text: '', x: 87, y: 368.2, width: 0, height: 12 },
      { text: 'Wir hören einander zu.', x: 87, y: 368.2, width: 122.7, height: 12 },
      { text: '', x: 87, y: 384.7, width: 0, height: 12 },
      {
        text: 'Wir sagen ehrlich, was nicht funktioniert.',
        x: 87,
        y: 384.7,
        width: 219.6,
        height: 12,
      },
      { text: '', x: 87, y: 402, width: 0, height: 12 },
      { text: 'Wir', x: 87, y: 402, width: 20.1, height: 12 },
      { text: ' ', x: 107.1, y: 402, width: 13.7, height: 12 },
      { text: 'feiern,', x: 117.4, y: 402, width: 34.3, height: 12 },
      { text: ' ', x: 151.7, y: 402, width: 13.7, height: 12 },
      { text: 'was', x: 161.9, y: 402, width: 20.1, height: 12 },
      { text: ' ', x: 182, y: 402, width: 13.7, height: 12 },
      { text: 'gelingt', x: 192.3, y: 402, width: 36.2, height: 12 },
      { text: ' ', x: 228.5, y: 402, width: 13.7, height: 12 },
      { text: '–', x: 238.8, y: 402, width: 7.7, height: 12 },
      { text: ' ', x: 246.5, y: 402, width: 13.7, height: 12 },
      { text: '„auch', x: 256.8, y: 402, width: 30.3, height: 12 },
      { text: ' ', x: 287.1, y: 402, width: 13.7, height: 12 },
      { text: 'die', x: 297.4, y: 402, width: 16.2, height: 12 },
      { text: ' ', x: 313.6, y: 402, width: 13.7, height: 12 },
      { text: 'kleinen', x: 323.8, y: 402, width: 39.2, height: 12 },
      { text: 'Schritte“.', x: 87, y: 418.5, width: 49.8, height: 12 },
      { text: '', x: 57, y: 447, width: 0, height: 12 },
      {
        text: 'Im kommenden Jahr wollen wir die Ein- und Ausgänge',
        x: 57,
        y: 447,
        width: 306,
        height: 12,
      },
      {
        text: 'der Halle umbauen, die Geschwindigkeitsbegrenzung auf',
        x: 57,
        y: 464.2,
        width: 306,
        height: 12,
      },
      {
        text: 'dem Hof durchsetzen und die Qualitätssicherungsmaß',
        x: 57,
        y: 480.7,
        width: 301.5,
        height: 12,
      },
      { text: '-', x: 358.5, y: 480.7, width: 4.5, height: 12 },
      { text: '', x: 57, y: 498, width: 0, height: 12 },
      {
        text: 'nahmen weiter ausbauen. Das wird anstrengend, aber ich',
        x: 57,
        y: 498,
        width: 306,
        height: 12,
      },
      {
        text: 'bin überzeugt, dass wir auch das schaffen.',
        x: 57,
        y: 514.5,
        width: 222.2,
        height: 12,
      },
    ],
  },
  {
    height: 595,
    items: [
      {
        text: 'Vielen Dank – und jetzt wünsche ich uns allen einen',
        x: 57,
        y: 63,
        width: 306,
        height: 12,
      },
      { text: 'schönen Abend!', x: 57, y: 79.5, width: 85.5, height: 12 },
    ],
  },
];

export function bytesOf(base64: string): Uint8Array {
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

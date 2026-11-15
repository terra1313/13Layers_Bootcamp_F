import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  PageBreak,
  PageNumber,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableOfContents,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const ACCENT = '0E7C86';
const ACCENT_SOFT = 'E6F2F3';
const GREY = '5A6B70';

const border = { style: BorderStyle.SINGLE, size: 1, color: 'C9D4D6' };
const cellBorders = { top: border, bottom: border, left: border, right: border };

/** Paragraphe de texte courant. */
export function p(text, options = {}) {
  return new Paragraph({
    spacing: { after: options.after ?? 140, before: options.before ?? 0, line: 300 },
    alignment: options.align,
    children: [
      new TextRun({
        text,
        size: options.size ?? 22,
        bold: options.bold,
        italics: options.italics,
        color: options.color,
        font: 'Calibri',
      }),
    ],
  });
}

/** Paragraphe composé de plusieurs fragments (gras, italique, code…). */
export function rich(runs, options = {}) {
  return new Paragraph({
    spacing: { after: options.after ?? 140, before: options.before ?? 0, line: 300 },
    alignment: options.align,
    children: runs.map((run) =>
      new TextRun({
        text: run.text,
        bold: run.bold,
        italics: run.italics,
        color: run.color,
        font: run.code ? 'Consolas' : 'Calibri',
        size: run.size ?? 22,
      }),
    ),
  });
}

export function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 360, after: 160 },
    children: [new TextRun({ text, bold: true, size: 32, color: ACCENT, font: 'Calibri' })],
  });
}

export function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 280, after: 120 },
    children: [new TextRun({ text, bold: true, size: 26, color: '123B40', font: 'Calibri' })],
  });
}

export function h3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 220, after: 100 },
    children: [new TextRun({ text, bold: true, size: 23, color: '123B40', font: 'Calibri' })],
  });
}

export function bullet(text, level = 0) {
  return new Paragraph({
    bullet: { level },
    spacing: { after: 80, line: 290 },
    children: [new TextRun({ text, size: 22, font: 'Calibri' })],
  });
}

export function numbered(text, level = 0) {
  return new Paragraph({
    numbering: { reference: 'etapes', level },
    spacing: { after: 80, line: 290 },
    children: [new TextRun({ text, size: 22, font: 'Calibri' })],
  });
}

/** Encadré « à retenir » : fond coloré, texte en retrait. */
export function callout(title, text) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.NONE },
      bottom: { style: BorderStyle.NONE },
      right: { style: BorderStyle.NONE },
      left: { style: BorderStyle.SINGLE, size: 12, color: ACCENT },
      insideHorizontal: { style: BorderStyle.NONE },
      insideVertical: { style: BorderStyle.NONE },
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { fill: ACCENT_SOFT, type: ShadingType.CLEAR },
            margins: { top: 160, bottom: 160, left: 220, right: 220 },
            children: [
              new Paragraph({
                spacing: { after: 60 },
                children: [new TextRun({ text: title, bold: true, size: 21, color: ACCENT, font: 'Calibri' })],
              }),
              new Paragraph({
                spacing: { line: 290 },
                children: [new TextRun({ text, size: 21, font: 'Calibri' })],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

/** Tableau : première ligne = en-têtes. */
export function table(headers, rows, options = {}) {
  const widths = options.widths;
  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map((header, index) =>
      new TableCell({
        borders: cellBorders,
        shading: { fill: ACCENT, type: ShadingType.CLEAR },
        margins: { top: 90, bottom: 90, left: 110, right: 110 },
        width: widths ? { size: widths[index], type: WidthType.PERCENTAGE } : undefined,
        children: [
          new Paragraph({
            children: [new TextRun({ text: header, bold: true, size: 20, color: 'FFFFFF', font: 'Calibri' })],
          }),
        ],
      }),
    ),
  });

  const bodyRows = rows.map(
    (row, rowIndex) =>
      new TableRow({
        children: row.map((value, index) =>
          new TableCell({
            borders: cellBorders,
            shading: rowIndex % 2 === 0 ? undefined : { fill: 'F7F9FA', type: ShadingType.CLEAR },
            margins: { top: 80, bottom: 80, left: 110, right: 110 },
            width: widths ? { size: widths[index], type: WidthType.PERCENTAGE } : undefined,
            children: String(value)
              .split('\n')
              .map(
                (line) =>
                  new Paragraph({
                    spacing: { line: 270 },
                    children: [new TextRun({ text: line, size: 20, font: 'Calibri' })],
                  }),
              ),
          }),
        ),
      }),
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [headerRow, ...bodyRows],
  });
}

export function code(lines) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.NONE },
      bottom: { style: BorderStyle.NONE },
      right: { style: BorderStyle.NONE },
      left: { style: BorderStyle.NONE },
      insideHorizontal: { style: BorderStyle.NONE },
      insideVertical: { style: BorderStyle.NONE },
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { fill: 'F2F4F5', type: ShadingType.CLEAR },
            margins: { top: 120, bottom: 120, left: 160, right: 160 },
            children: lines.map(
              (line) =>
                new Paragraph({
                  spacing: { after: 0, line: 250 },
                  children: [new TextRun({ text: line, size: 18, font: 'Consolas' })],
                }),
            ),
          }),
        ],
      }),
    ],
  });
}

export function spacer(after = 200) {
  return new Paragraph({ spacing: { after }, children: [] });
}

export function pageBreak() {
  return new Paragraph({ children: [new PageBreak()] });
}

/** Page de garde : titre, sous-titre, méta-données. */
export function coverPage({ title, subtitle, version, date, author, summary }) {
  return [
    new Paragraph({ spacing: { before: 1600 }, children: [] }),
    new Paragraph({
      spacing: { after: 80 },
      children: [new TextRun({ text: 'AQUAFACTURE', bold: true, size: 24, color: ACCENT, font: 'Calibri' })],
    }),
    new Paragraph({
      spacing: { after: 200 },
      children: [new TextRun({ text: title, bold: true, size: 52, color: '123B40', font: 'Calibri' })],
    }),
    new Paragraph({
      spacing: { after: 500 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 18, color: ACCENT, space: 6 } },
      children: [new TextRun({ text: subtitle, size: 26, color: GREY, font: 'Calibri' })],
    }),
    ...(summary ? [p(summary, { italics: true, color: GREY })] : []),
    spacer(400),
    table(
      ['Élément', 'Valeur'],
      [
        ['Version', version],
        ['Date', date],
        ['Auteur', author],
        ['Statut', 'Document de travail, mis à jour au fil des sprints'],
      ],
      { widths: [30, 70] },
    ),
    pageBreak(),
  ];
}

/** Sommaire automatique (mis à jour par Word à l'ouverture : F9). */
export function toc() {
  return [
    h1('Sommaire'),
    new TableOfContents('Sommaire', { hyperlink: true, headingStyleRange: '1-3' }),
    p('Si le sommaire apparaît vide, sélectionnez-le et appuyez sur F9 pour le mettre à jour.', {
      italics: true,
      size: 19,
      color: GREY,
    }),
    pageBreak(),
  ];
}

/** Assemble et écrit le document. */
export async function saveDocument(outputPath, { title, subtitle, version, date, author, summary, withToc = true, body }) {
  const doc = new Document({
    creator: author,
    title,
    description: subtitle,
    styles: {
      default: {
        document: { run: { font: 'Calibri', size: 22 }, paragraph: { spacing: { line: 300 } } },
      },
    },
    numbering: {
      config: [
        {
          reference: 'etapes',
          levels: [
            { level: 0, format: 'decimal', text: '%1.', alignment: AlignmentType.START },
            { level: 1, format: 'lowerLetter', text: '%2.', alignment: AlignmentType.START },
          ],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: { margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'D7E1E3', space: 4 } },
                spacing: { after: 120 },
                children: [
                  new TextRun({ text: 'AquaFacture — ', bold: true, size: 18, color: ACCENT, font: 'Calibri' }),
                  new TextRun({ text: title, size: 18, color: GREY, font: 'Calibri' }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                border: { top: { style: BorderStyle.SINGLE, size: 6, color: 'D7E1E3', space: 4 } },
                children: [
                  new TextRun({ text: 'Page ', size: 17, color: GREY, font: 'Calibri' }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 17, color: GREY, font: 'Calibri' }),
                  new TextRun({ text: ' sur ', size: 17, color: GREY, font: 'Calibri' }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 17, color: GREY, font: 'Calibri' }),
                ],
              }),
            ],
          }),
        },
        children: [
          ...coverPage({ title, subtitle, version, date, author, summary }),
          ...(withToc ? toc() : []),
          ...body,
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, buffer);
  return outputPath;
}

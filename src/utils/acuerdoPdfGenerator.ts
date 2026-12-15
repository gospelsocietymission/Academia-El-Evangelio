import { jsPDF } from 'jspdf';

export interface AcuerdoFormData {
  entityName: string;
  entityAddress: string;
  representativeName: string;
  city: string;
  day: string;
  month: string;
  yearDigit: string;
}

interface TextSegment {
  text: string;
  bold?: boolean;
  underline?: boolean;
}

interface WordToken {
  word: string;
  bold: boolean;
  underline: boolean;
  width: number;
}

function addPageFooter(doc: jsPDF, pageNum: number, totalPages: number) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 15;

  doc.setDrawColor(200, 180, 130);
  doc.setLineWidth(0.3);
  doc.line(marginX, pageHeight - 12, pageWidth - marginX, pageHeight - 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(110, 110, 110);
  doc.text(
    'Academia Bíblica El Evangelio · Acuerdo de Entendimiento y Cooperación Ministerial · academiabiblica.net',
    marginX,
    pageHeight - 8
  );
  doc.text(`Página ${pageNum} de ${totalPages}`, pageWidth - marginX, pageHeight - 8, {
    align: 'right',
  });
}

function drawFounderSignature(doc: jsPDF, originX: number, baselineY: number) {
  // Renders a crisp vector handwritten ink signature for Misionero Isaías Martínez
  // Coordinates are designed in a 175 x 42 virtual box and scaled cleanly to ~48 x 11.5 mm
  const s = 0.275;
  const topY = baselineY - 11.4;
  const px = (x: number) => originX + x * s;
  const py = (y: number) => topY + y * s;

  doc.saveGraphicsState();
  doc.setDrawColor(25, 55, 130);
  doc.setLineWidth(0.46);

  // Capital "I" + "saías"
  doc.moveTo(px(10), py(14));
  doc.curveTo(px(16), py(10), px(25), py(8), px(30), py(9.5));
  doc.stroke();

  doc.moveTo(px(21), py(10));
  doc.curveTo(px(18), py(18), px(15), py(26), px(12.5), py(32));
  doc.curveTo(px(11), py(35), px(16), py(35), px(22), py(29.5));
  doc.curveTo(px(25.5), py(26), px(28.5), py(23), px(30.5), py(25));
  doc.curveTo(px(32), py(27), px(29), py(31), px(33.5), py(30));
  doc.curveTo(px(37.5), py(29), px(40), py(24), px(43), py(26));
  doc.curveTo(px(45), py(28), px(42.5), py(31), px(46.5), py(30));
  doc.curveTo(px(49.5), py(29), px(51), py(23.5), px(52.5), py(22));
  doc.curveTo(px(53.5), py(25), px(52), py(31), px(56.5), py(30));
  doc.curveTo(px(60.5), py(29), px(63), py(24), px(66), py(26));
  doc.curveTo(px(68), py(28), px(65), py(31), px(69.5), py(30));
  doc.curveTo(px(73), py(29), px(75.5), py(25), px(77.5), py(27));
  doc.curveTo(px(78.5), py(29), px(75.5), py(32), px(80), py(30));
  doc.stroke();

  // Accent / dot on "i" and "í"
  doc.setLineWidth(0.42);
  doc.moveTo(px(52), py(17.5));
  doc.curveTo(px(53), py(16.5), px(54), py(16.5), px(55), py(17.5));
  doc.stroke();

  doc.moveTo(px(63.5), py(16.5));
  doc.curveTo(px(65.5), py(15), px(67.5), py(14), px(69.5), py(13));
  doc.stroke();

  // Capital "M" + "artínez"
  doc.setLineWidth(0.46);
  doc.moveTo(px(86), py(31.5));
  doc.curveTo(px(88), py(20), px(91), py(10), px(94), py(12));
  doc.curveTo(px(96), py(14), px(96), py(24), px(97), py(28));
  doc.curveTo(px(99), py(21.5), px(103), py(11), px(106), py(13));
  doc.curveTo(px(108), py(15), px(107), py(25), px(108.5), py(29));
  doc.curveTo(px(112), py(27), px(115), py(23), px(118), py(25));
  doc.curveTo(px(120), py(27), px(118), py(30), px(122.5), py(29));
  doc.curveTo(px(126.5), py(28), px(128.5), py(17), px(130.5), py(14));
  doc.curveTo(px(131.5), py(18), px(129.5), py(28), px(133.5), py(29));
  doc.curveTo(px(137.5), py(29), px(141.5), py(24), px(145.5), py(26));
  doc.curveTo(px(148.5), py(27.5), px(146.5), py(31), px(152.5), py(28));
  doc.curveTo(px(157), py(26), px(163), py(24), px(169), py(23));
  doc.stroke();

  // "t" crossbar and "í" acute
  doc.setLineWidth(0.4);
  doc.moveTo(px(125), py(19));
  doc.curveTo(px(129.5), py(18.2), px(134), py(18), px(138), py(17.5));
  doc.stroke();

  doc.moveTo(px(136), py(14.5));
  doc.curveTo(px(138), py(13.2), px(140), py(12.2), px(142), py(11.5));
  doc.stroke();

  // Signature underline flourish
  doc.setLineWidth(0.38);
  doc.moveTo(px(14), py(37.5));
  doc.curveTo(px(55), py(34), px(105), py(33), px(162), py(34));
  doc.stroke();

  doc.restoreGraphicsState();
}

function createRichRenderer(doc: jsPDF) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 15;
  const maxWidth = pageWidth - marginX * 2;
  const topMargin = 16;
  const bottomMargin = 15;
  let y = 16;

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - bottomMargin) {
      doc.addPage();
      y = topMargin;
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.5);
      doc.setTextColor(130, 130, 130);
      doc.text(
        'Acuerdo de Entendimiento y Cooperación Ministerial — Academia Bíblica El Evangelio',
        marginX,
        10.5
      );
      doc.setDrawColor(217, 119, 6);
      doc.setLineWidth(0.25);
      doc.line(marginX, 12.2, pageWidth - marginX, 12.2);
    }
  };

  const renderSectionTitle = (title: string) => {
    ensureSpace(9.5);
    y += 1.0;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.1);
    doc.setTextColor(15, 23, 42);
    doc.text(title, marginX, y);
    y += 1.2;
    doc.setDrawColor(217, 119, 6);
    doc.setLineWidth(0.4);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 3.4;
  };

  const renderRichParagraph = (
    segments: TextSegment[],
    options?: { indent?: number; fontSize?: number; lineHeight?: number; spaceAfter?: number }
  ) => {
    const indent = options?.indent ?? 0;
    const fontSize = options?.fontSize ?? 8.8;
    const lineHeight = options?.lineHeight ?? 3.85;
    const spaceAfter = options?.spaceAfter ?? 1.65;
    const effectiveWidth = maxWidth - indent;

    const tokens: WordToken[] = [];
    for (const seg of segments) {
      const bold = Boolean(seg.bold);
      const underline = Boolean(seg.underline);
      doc.setFont('times', bold ? 'bold' : 'normal');
      doc.setFontSize(fontSize);

      const parts = seg.text.split(/(\s+)/);
      for (const part of parts) {
        if (part.length === 0) continue;
        tokens.push({
          word: part,
          bold,
          underline,
          width: doc.getTextWidth(part),
        });
      }
    }

    const lines: WordToken[][] = [];
    let currentLine: WordToken[] = [];
    let currentWidth = 0;

    for (const token of tokens) {
      const isWhitespace = /^\s+$/.test(token.word);
      if (currentLine.length === 0 && isWhitespace) {
        continue;
      }
      if (currentWidth + token.width > effectiveWidth && currentLine.length > 0 && !isWhitespace) {
        while (currentLine.length > 0 && /^\s+$/.test(currentLine[currentLine.length - 1].word)) {
          currentLine.pop();
        }
        lines.push(currentLine);
        currentLine = [token];
        currentWidth = token.width;
      } else {
        currentLine.push(token);
        currentWidth += token.width;
      }
    }
    if (currentLine.length > 0) {
      while (currentLine.length > 0 && /^\s+$/.test(currentLine[currentLine.length - 1].word)) {
        currentLine.pop();
      }
      if (currentLine.length > 0) {
        lines.push(currentLine);
      }
    }

    for (const line of lines) {
      ensureSpace(lineHeight);
      let cursorX = marginX + indent;
      for (const tok of line) {
        doc.setFont('times', tok.bold ? 'bold' : 'normal');
        doc.setFontSize(fontSize);
        doc.setTextColor(30, 41, 59);
        doc.text(tok.word, cursorX, y);
        if (tok.underline && !/^\s+$/.test(tok.word)) {
          doc.setDrawColor(71, 85, 105);
          doc.setLineWidth(0.22);
          doc.line(cursorX, y + 0.7, cursorX + tok.width, y + 0.7);
        }
        cursorX += tok.width;
      }
      y += lineHeight;
    }

    y += spaceAfter;
  };

  const renderBullet = (bulletPrefix: string, segments: TextSegment[]) => {
    const indent = 5;
    ensureSpace(4.2);
    doc.setFont('times', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(180, 83, 9);
    doc.text(bulletPrefix, marginX + 1, y);
    renderRichParagraph(segments, { indent, spaceAfter: 1.25 });
  };

  return {
    getY: () => y,
    setY: (newY: number) => {
      y = newY;
    },
    ensureSpace,
    renderSectionTitle,
    renderRichParagraph,
    renderBullet,
    marginX,
    pageWidth,
    maxWidth,
  };
}

export function buildAcuerdoPdf(data: AcuerdoFormData): { doc: jsPDF; fileName: string } {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter',
  });

  const entityDisplay = data.entityName.trim() || '________________________________________';
  const addressDisplay =
    data.entityAddress.trim() || '______________________________________________________';
  const repDisplay = data.representativeName.trim() || '____________________________________';
  const cityDisplay = data.city.trim() || '________________________';
  const dayDisplay = data.day.trim() || '______';
  const monthDisplay = data.month.trim() || '__________________';
  const yearDigitDisplay = data.yearDigit.trim() || '___';

  const r = createRichRenderer(doc);

  // Institutional Top Banner (compact so full 7-clause agreement + signatures fit cleanly on 2 pages)
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, r.pageWidth, 24, 'F');
  doc.setFillColor(245, 158, 11);
  doc.rect(0, 24, r.pageWidth, 1.1, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(251, 191, 36);
  doc.text('Academia Bíblica El Evangelio · "Nuestra misión es educar"', r.pageWidth / 2, 7.5, {
    align: 'center',
  });

  doc.setFont('times', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text('Acuerdo de Entendimiento y Cooperación Ministerial', r.pageWidth / 2, 14.5, {
    align: 'center',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(203, 213, 225);
  doc.text(
    'academiabiblica.net  |  WhatsApp: +505 8934-1763  |  gospelsocietymission@gmail.com',
    r.pageWidth / 2,
    20.5,
    { align: 'center' }
  );

  r.setY(31);

  // Entre:
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(15, 23, 42);
  doc.text('Entre:', r.marginX, r.getY());
  r.setY(r.getY() + 4.2);

  r.renderRichParagraph([
    { text: 'Por una parte, ' },
    { text: 'Academia Bíblica El Evangelio', bold: true },
    { text: ', con domicilio de carácter virtual, en adelante denominada ' },
    { text: '"la Academia"', bold: true },
    { text: ';' },
  ]);

  r.renderRichParagraph([
    { text: 'Y por la otra parte, ' },
    { text: entityDisplay, bold: true, underline: Boolean(data.entityName.trim()) },
    { text: ', con domicilio físico ubicado en ' },
    { text: addressDisplay, bold: true, underline: Boolean(data.entityAddress.trim()) },
    { text: ', en adelante denominada ' },
    { text: '"la Iglesia Aliada"', bold: true },
    { text: ' (o ' },
    { text: '"el Centro de Capacitación"', bold: true },
    { text: '), representada por ' },
    { text: repDisplay, bold: true, underline: Boolean(data.representativeName.trim()) },
    { text: '.' },
  ]);

  r.renderRichParagraph([
    { text: 'Ambas instituciones, denominadas conjuntamente como ' },
    { text: '"las Partes"', bold: true },
    {
      text: ', acuerdan celebrar el presente Acuerdo de Entendimiento bajo las siguientes declaraciones y cláusulas:',
    },
  ]);

  // Cláusula Primera
  r.renderSectionTitle('Cláusula Primera: Naturaleza de la relación');
  r.renderRichParagraph([
    { text: 'Las partes acuerdan expresamente que el presente convenio constituye una ' },
    { text: 'alianza de cooperación y relación ministerial', bold: true },
    {
      text: ', y bajo ninguna circunstancia crea o implica una relación de subordinación laboral, sociedad mercantil, agencia o dependencia administrativa entre ellas. Ambas entidades actuarán con plena autonomía institucional durante la vigencia de este acuerdo.',
    },
  ]);

  // Cláusula Segunda
  r.renderSectionTitle('Cláusula Segunda: Oferta académica y programa pastoral');
  r.renderRichParagraph([
    { text: 'La Academia', bold: true },
    {
      text: ', en cumplimiento de su función educativa y diseño de planes de estudio, pone a disposición el siguiente programa:',
    },
  ]);

  r.renderBullet('•', [
    { text: 'Actualización Ministerial: ', bold: true },
    { text: 'Capacitación continua para pastores y líderes de iglesias.' },
  ]);
  r.renderBullet('•', [
    { text: 'Modalidad: ', bold: true },
    { text: 'Programa flexible mediante el cual se invita a ' },
    { text: 'la Iglesia Aliada', bold: true },
    { text: ' a constituirse como un ' },
    { text: 'Centro de Capacitación Ministerial', bold: true },
    { text: ' de ' },
    { text: 'la Academia', bold: true },
    { text: '.' },
  ]);
  r.renderBullet('•', [
    { text: 'Operatividad: ', bold: true },
    { text: 'La Academia', bold: true },
    {
      text: ' proveerá una extensa variedad de temas y materiales de estudio (en formato PDF o mediante su plataforma en línea). Los pastores de las iglesias locales fungirán como ',
    },
    { text: 'Mentores de Campo', bold: true },
    { text: ', impartiendo las clases a sus propios miembros o a creyentes invitados.' },
  ]);
  r.renderBullet('•', [
    { text: 'Creación de nuevos cursos: ', bold: true },
    {
      text: 'El Mentor de Campo podrá preparar material propio para impartirlo; no obstante, deberá someterlo previamente a ',
    },
    { text: 'la Academia', bold: true },
    {
      text: ' para su revisión, aprobación, modificación o rechazo antes de ser enseñado bajo el respaldo institucional.',
    },
  ]);
  r.renderBullet('•', [
    { text: 'Duración y certificación: ', bold: true },
    { text: 'Cada curso impartido deberá tener una duración promedio de ' },
    { text: '50 minutos', bold: true },
    { text: '. El alumno deberá aprobar un mínimo de ' },
    { text: '10 cursos', bold: true },
    {
      text: ' para hacerse acreedor a un Diploma o Certificado de Participación. Independientemente del tiempo calendario que tome completar los módulos, el diploma será emitido una vez que el estudiante alcance los 10 cursos aprobados.',
    },
  ]);

  // Cláusula Tercera
  r.renderSectionTitle(
    'Cláusula Tercera: Compromisos doctrinales y administrativos de la iglesia aliada'
  );
  r.renderRichParagraph([
    { text: 'Por medio del presente acuerdo, ' },
    { text: entityDisplay, bold: true, underline: Boolean(data.entityName.trim()) },
    { text: ' asume los siguientes compromisos:' },
  ]);
  r.renderBullet('1.', [
    { text: 'Fidelidad doctrinal: ', bold: true },
    { text: 'Enseñar fielmente los contenidos provistos por ' },
    { text: 'la Academia', bold: true },
    { text: ', o acatar íntegramente las correcciones realizadas a los materiales propios sometidos a revisión. ' },
    { text: 'La Academia', bold: true },
    { text: ', siendo de convicción y corte ' },
    { text: 'Reformado', bold: true },
    {
      text: ', mantiene un estándar riguroso respecto a la doctrina impartida; aunque respeta la identidad de todas las denominaciones cristianas, toda enseñanza impartida bajo el nombre y respaldo de ',
    },
    { text: 'la Academia', bold: true },
    { text: ' deberá apegarse estrictamente a los contenidos teológicos Reformados suministrados.' },
  ]);
  r.renderBullet('2.', [
    { text: 'Registro y control: ', bold: true },
    {
      text: 'Mantener actualizado el registro de asistencia y la base de datos de los estudiantes inscritos en su Centro de Capacitación, reportándolos oportunamente a ',
    },
    { text: 'la Academia', bold: true },
    { text: ' para el seguimiento académico y la emisión de certificados.' },
  ]);

  // Cláusula Cuarta
  r.renderSectionTitle('Cláusula Cuarta: Régimen económico y aranceles');
  r.renderRichParagraph([
    { text: 'La Academia', bold: true },
    {
      text: ' no realizará ningún cobro institucional por la implementación de estos programas ni por la provisión de los materiales de estudio. Sin embargo, el ',
    },
    { text: 'Mentor de Campo', bold: true },
    {
      text: ' queda en plena libertad de establecer y cobrar a sus miembros o estudiantes locales la cuota de recuperación que considere pertinente para cubrir sus costos operativos, sin obligación de rendir cuentas financieras a ',
    },
    { text: 'la Academia', bold: true },
    { text: ' por dichos ingresos.' },
  ]);

  // Cláusula Quinta
  r.renderSectionTitle('Cláusula Quinta: Colaboración espiritual y ofrenda misionera voluntaria');
  r.renderRichParagraph([
    {
      text: 'Como expresión de comunión cristiana y respaldo mutuo en la obra del Evangelio, se establece lo siguiente de manera estrictamente voluntaria:',
    },
  ]);
  r.renderBullet('1.', [
    { text: 'Respaldo a la Academia: ', bold: true },
    { text: entityDisplay, bold: true, underline: Boolean(data.entityName.trim()) },
    {
      text: ' tendrá a bien incluir dentro de sus reuniones de oración un tiempo especial para interceder por ',
    },
    { text: 'la Academia', bold: true },
    {
      text: ' y sus estudiantes internacionales. Asimismo, de serle posible y como un gesto de amor y aprecio ministerial, procurará enviar una ofrenda misionera mensual voluntaria no menor a ',
    },
    { text: '$0.75 USD', bold: true },
    { text: ' (setenta y cinco centavos de dólar estadounidense).' },
  ]);
  r.renderBullet('2.', [
    { text: 'Respaldo a la obra misionera: ', bold: true },
    { text: entityDisplay, bold: true, underline: Boolean(data.entityName.trim()) },
    { text: ' asume el compromiso fraternal de orar por el Misionero ' },
    { text: 'Isaías Martínez', bold: true },
    {
      text: ' y sus proyectos educativos, así como contribuir en la medida de sus posibilidades al fortalecimiento de las relaciones ministeriales que él desarrolla. De igual manera, si le fuere posible, procurará recolectar una ofrenda misionera anual voluntaria no menor a ',
    },
    { text: '$1.00 USD', bold: true },
    { text: ' (un dólar estadounidense) al año, como gesto de amor para bendecir el avance de la obra.' },
  ]);

  // Cláusula Sexta (Naturaleza vocacional de los certificados y exención de responsabilidad)
  r.renderSectionTitle(
    'Cláusula Sexta: Naturaleza vocacional de los certificados y exención de responsabilidad'
  );
  r.renderRichParagraph([
    {
      text: 'Las Partes y los estudiantes participantes reconocen y aceptan expresamente que todos los diplomas, constancias o certificados emitidos por ',
    },
    { text: 'la Academia', bold: true },
    {
      text: ' constituyen únicamente certificados de participación de carácter ',
    },
    { text: 'vocacional, eclesiástico y estrictamente religioso', bold: true },
    {
      text: ', otorgados exclusivamente para el uso, goce y edificación del alumno dentro de su ámbito ministerial. Dichos documentos acreditan formación bíblica no formal y carecen de validez académica oficial, reconocimiento estatal o equivalencia universitaria o técnica ante ministerios de educación u organismos gubernamentales de cualquier país.',
    },
  ]);
  r.renderRichParagraph([
    { text: 'En consecuencia, ' },
    { text: entityDisplay, bold: true, underline: Boolean(data.entityName.trim()) },
    {
      text: ' se compromete a informar claramente esta condición a sus estudiantes antes de iniciar cualquier curso. Queda expresamente establecido que ni los estudiantes, ni el Mentor de Campo, ni la Iglesia Aliada, ni terceros podrán interponer reclamos, acciones administrativas o demandas legales de ninguna índole (civil, laboral, mercantil o educativa) en contra de ',
    },
    { text: 'Academia Bíblica El Evangelio', bold: true },
    { text: ', su plataforma digital (academiabiblica.net), sus representantes o del Misionero ' },
    { text: 'Isaías Martínez', bold: true },
    {
      text: ', respecto al alcance, validez secular, uso, emisión o reconocimiento de los certificados de participación otorgados.',
    },
  ]);

  // Cláusula Séptima (Vigencia y terminación)
  r.renderSectionTitle('Cláusula Séptima: Vigencia y terminación');
  r.renderRichParagraph([
    {
      text: 'El presente Acuerdo de Entendimiento entrará en vigor a partir de la fecha de su firma y tendrá una duración ',
    },
    { text: 'indefinida', bold: true },
    {
      text: ', pudiendo darse por terminado por cualquiera de las partes mediante aviso previo por escrito con al menos treinta (30) días de anticipación, procurando siempre concluir los módulos que se encuentren en curso para no perjudicar a los estudiantes.',
    },
  ]);

  // Closing and signatures
  r.renderRichParagraph([
    {
      text: 'En señal de conformidad y mutuo acuerdo, las partes firman el presente documento en dos ejemplares del mismo tenor y valor, en la ciudad de ',
    },
    { text: cityDisplay, bold: true, underline: Boolean(data.city.trim()) },
    { text: ', a los ' },
    { text: dayDisplay, bold: true, underline: Boolean(data.day.trim()) },
    { text: ' días del mes de ' },
    { text: monthDisplay, bold: true, underline: Boolean(data.month.trim()) },
    { text: ' del año 202' },
    { text: yearDigitDisplay, bold: true, underline: Boolean(data.yearDigit.trim()) },
    { text: '.' },
  ]);

  r.ensureSpace(42);
  r.setY(r.getY() + 16);

  const colWidth = 84;
  const leftX = r.marginX;
  const rightX = r.pageWidth - r.marginX - colWidth;
  const lineY = r.getY();

  doc.setFont('times', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(15, 23, 42);
  doc.text('Por Academia Bíblica El Evangelio', leftX, lineY - 14.5);
  doc.text('Por la Iglesia Aliada (Centro de Capacitación)', rightX, lineY - 14.5);

  // Pre-signed handwritten vector signature for Misionero Isaías Martínez
  drawFounderSignature(doc, leftX + 2, lineY - 0.8);

  doc.setDrawColor(51, 65, 85);
  doc.setLineWidth(0.4);
  doc.line(leftX, lineY, leftX + colWidth, lineY);
  doc.line(rightX, lineY, rightX + colWidth, lineY);

  // Left signature text
  doc.setFont('times', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(15, 23, 42);
  doc.text('Misionero Isaías Martínez', leftX, lineY + 4.2);
  doc.setFont('times', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(71, 85, 105);
  doc.text('Director / Representante', leftX, lineY + 8);
  doc.text('Dirección: Domicilio Virtual (academiabiblica.net)', leftX, lineY + 11.8);

  // Right signature text
  doc.setFont('times', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(15, 23, 42);
  const sigRep = data.representativeName.trim() || '[Nombre del Pastor / Representante]';
  const repLines = doc.splitTextToSize(sigRep, colWidth);
  doc.text(repLines, rightX, lineY + 4.2);

  const afterRepY = lineY + 4.2 + repLines.length * 3.6;
  doc.setFont('times', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(71, 85, 105);
  doc.text('Pastor / Representante Legal', rightX, afterRepY);

  const sigAddress = data.entityAddress.trim() || '[Dirección del Centro de Capacitación]';
  const addrLines = doc.splitTextToSize(`Dirección: ${sigAddress}`, colWidth);
  doc.text(addrLines, rightX, afterRepY + 3.8);

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    addPageFooter(doc, p, totalPages);
  }

  const slug = data.entityName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '_')
    .replace(/^_+|_+$/g, '');
  const fileName = slug
    ? `Acuerdo_Entendimiento_${slug}.pdf`
    : 'Acuerdo_Entendimiento_Academia_El_Evangelio.pdf';

  return { doc, fileName };
}

import JSZip from 'jszip';

/**
 * Biểu đồ Excel thật (sửa được trong Excel). exceljs không tạo được biểu đồ nên ghi thêm phần biểu
 * đồ (DrawingML) vào gói .xlsx đã dựng.
 */

/** Nhóm nhãn và giá trị, kèm vùng ô tương ứng để biểu đồ liên kết với bảng. */
export interface Series {
  labels: string[];
  values: number[];
  labelRef: string;
  valueRef: string;
}

/** Vị trí biểu đồ theo [cột đầu, dòng đầu, cột cuối, dòng cuối], đếm từ 0. */
export type Place = [number, number, number, number];

export interface Chart {
  kind: 'column' | 'pie';
  series: Series;
  place: Place;
}

const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const DRAW = 'http://schemas.openxmlformats.org/drawingml/2006';
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const PIE_COLORS = ['F4B183', '9DC3E6', '8EA9DB', '1F3864', 'C00000'];

const escapeXml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const font = (size: number, bold: boolean) =>
  `<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="${size}" b="${bold ? 1 : 0}">` +
  '<a:latin typeface="Times New Roman"/></a:defRPr></a:pPr><a:endParaRPr lang="vi-VN"/></a:p></c:txPr>';

const solid = (rgb: string) =>
  `<c:spPr><a:solidFill><a:srgbClr val="${rgb}"/></a:solidFill></c:spPr>`;

const points = (values: (string | number)[]) =>
  `<c:ptCount val="${values.length}"/>` +
  values.map((v, i) => `<c:pt idx="${i}"><c:v>${escapeXml(String(v))}</c:v></c:pt>`).join('');

const data = ({ labels, values, labelRef, valueRef }: Series) =>
  `<c:cat><c:strRef><c:f>${escapeXml(labelRef)}</c:f><c:strCache>${points(labels)}</c:strCache></c:strRef></c:cat>` +
  `<c:val><c:numRef><c:f>${escapeXml(valueRef)}</c:f><c:numCache><c:formatCode>General</c:formatCode>${points(values)}</c:numCache></c:numRef></c:val>`;

/** Số ghi trên cột, hoặc phần trăm trên lát tròn. */
const dataLabels = (format: string, position: string, percent: boolean, hidden = '') =>
  `<c:dLbls>${hidden}<c:numFmt formatCode="${format}" sourceLinked="0"/>` +
  // Số trên lát tròn cần nền trắng để đọc được trên lát đậm.
  `<c:spPr>${percent ? '<a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill>' : '<a:noFill/>'}` +
  `<a:ln><a:noFill/></a:ln></c:spPr>${font(percent ? 1100 : 1000, true)}` +
  `<c:dLblPos val="${position}"/><c:showLegendKey val="0"/><c:showVal val="${percent ? 0 : 1}"/>` +
  '<c:showCatName val="0"/><c:showSerName val="0"/>' +
  `<c:showPercent val="${percent ? 1 : 0}"/><c:showBubbleSize val="0"/></c:dLbls>`;

const space = (plot: string, legend = '') =>
  `${XML}<c:chartSpace xmlns:c="${DRAW}/chart" xmlns:a="${DRAW}/main" xmlns:r="${REL}">` +
  '<c:roundedCorners val="0"/><c:chart><c:autoTitleDeleted val="1"/>' +
  `<c:plotArea><c:layout/>${plot}</c:plotArea>${legend}<c:plotVisOnly val="0"/></c:chart>` +
  '<c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr></c:chartSpace>';

/** Cột ghi số theo triệu đồng, không lưới và trục đứng; cột 0 không ghi số. */
const columnChart = (series: Series) =>
  space(
    '<c:barChart><c:barDir val="col"/><c:grouping val="clustered"/><c:varyColors val="0"/>' +
      `<c:ser><c:idx val="0"/><c:order val="0"/>${solid('2F5597')}<c:invertIfNegative val="0"/>` +
      `${dataLabels('#,##0.0,,;;', 'outEnd', false)}${data(series)}</c:ser>` +
      '<c:gapWidth val="45"/><c:axId val="1"/><c:axId val="2"/></c:barChart>' +
      '<c:catAx><c:axId val="1"/><c:scaling><c:orientation val="minMax"/></c:scaling>' +
      '<c:delete val="0"/><c:axPos val="b"/><c:majorTickMark val="none"/>' +
      `<c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>${font(800, false)}` +
      '<c:crossAx val="2"/></c:catAx>' +
      '<c:valAx><c:axId val="2"/><c:scaling><c:orientation val="minMax"/><c:min val="0"/></c:scaling>' +
      '<c:delete val="1"/><c:axPos val="l"/><c:crossAx val="1"/></c:valAx>'
  );

function pieChart(series: Series): string {
  const slices = series.values
    .map(
      (_, i) =>
        `<c:dPt><c:idx val="${i}"/><c:bubble3D val="0"/>${solid(PIE_COLORS[i % PIE_COLORS.length])}</c:dPt>`
    )
    .join('');
  // Lát bằng 0 không ghi "0%".
  const empty = series.values
    .map((v, i) => (v === 0 ? `<c:dLbl><c:idx val="${i}"/><c:delete val="1"/></c:dLbl>` : ''))
    .join('');
  return space(
    '<c:pieChart><c:varyColors val="1"/><c:ser><c:idx val="0"/><c:order val="0"/>' +
      `${slices}${dataLabels('0%', 'bestFit', true, empty)}${data(series)}</c:ser>` +
      '<c:firstSliceAng val="0"/></c:pieChart>',
    `<c:legend><c:legendPos val="r"/><c:overlay val="0"/>${font(1100, false)}</c:legend>`
  );
}

const anchor = ([c1, r1, c2, r2]: Place, i: number) => {
  const at = (col: number, row: number) =>
    `<xdr:col>${col}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${row}</xdr:row><xdr:rowOff>0</xdr:rowOff>`;
  return (
    `<xdr:twoCellAnchor editAs="oneCell"><xdr:from>${at(c1, r1)}</xdr:from><xdr:to>${at(c2, r2)}</xdr:to>` +
    `<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${i + 2}" name="Chart ${i + 1}"/>` +
    '<xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm>' +
    `<a:graphic><a:graphicData uri="${DRAW}/chart"><c:chart r:id="rId${i + 1}"/></a:graphicData></a:graphic>` +
    '</xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>'
  );
};

const relationships = (type: string, targets: string[]) =>
  `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
  targets
    .map((t, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/${type}" Target="${t}"/>`)
    .join('') +
  '</Relationships>';

const override = (part: string, type: string) =>
  `<Override PartName="${part}" ContentType="application/vnd.openxmlformats-officedocument.${type}+xml"/>`;

/** Gắn biểu đồ vào trang tính đầu tiên. Trang tính chưa được có ảnh hay liên kết nào khác. */
export async function addCharts(workbook: ArrayBuffer, charts: Chart[]): Promise<Buffer> {
  const zip = await JSZip.loadAsync(workbook);
  const sheetPath = 'xl/worksheets/sheet1.xml';
  const relsPath = 'xl/worksheets/_rels/sheet1.xml.rels';
  if (zip.file(relsPath)) throw new Error('Trang tính đã có liên kết, không gắn được biểu đồ');

  charts.forEach((chart, i) => {
    const draw = chart.kind === 'pie' ? pieChart : columnChart;
    zip.file(`xl/charts/chart${i + 1}.xml`, draw(chart.series));
  });
  zip.file(
    'xl/drawings/drawing1.xml',
    `${XML}<xdr:wsDr xmlns:xdr="${DRAW}/spreadsheetDrawing" xmlns:a="${DRAW}/main" xmlns:r="${REL}" xmlns:c="${DRAW}/chart">` +
      `${charts.map((c, i) => anchor(c.place, i)).join('')}</xdr:wsDr>`
  );
  zip.file(
    'xl/drawings/_rels/drawing1.xml.rels',
    relationships(
      'chart',
      charts.map((_, i) => `../charts/chart${i + 1}.xml`)
    )
  );
  const sheet = await zip.file(sheetPath)!.async('string');
  zip.file(sheetPath, sheet.replace('</worksheet>', '<drawing r:id="rId1"/></worksheet>'));
  zip.file(relsPath, relationships('drawing', ['../drawings/drawing1.xml']));

  const typesPath = '[Content_Types].xml';
  const types = await zip.file(typesPath)!.async('string');
  const added =
    override('/xl/drawings/drawing1.xml', 'drawing') +
    charts.map((_, i) => override(`/xl/charts/chart${i + 1}.xml`, 'drawingml.chart')).join('');
  zip.file(typesPath, types.replace('</Types>', `${added}</Types>`));

  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

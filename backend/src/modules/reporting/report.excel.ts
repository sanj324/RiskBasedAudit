import ExcelJS from "exceljs";

type ExcelOptions = {
  title: string;
  rows: Array<Record<string, unknown>>;
  watermarkText?: string;
};

export async function buildReportExcel({ title, rows, watermarkText }: ExcelOptions) {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Report");

  worksheet.addRow([title]);
  worksheet.addRow([`Generated At`, new Date().toLocaleString("en-IN")]);

  if (watermarkText) {
    worksheet.addRow([`Watermark`, watermarkText]);
  }

  worksheet.addRow([]);

  if (rows.length > 0) {
    const columns = Object.keys(rows[0]).map((key) => ({
      header: key,
      key,
      width: 24
    }));

    worksheet.columns = columns;
    rows.forEach((row) => worksheet.addRow(row));
  } else {
    worksheet.addRow(["No data available for the selected report parameters"]);
  }

  return workbook.xlsx.writeBuffer();
}

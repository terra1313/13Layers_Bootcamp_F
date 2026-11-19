package com.aquafacture.backend.pdf;

import com.aquafacture.backend.common.util.MoneyUtils;
import com.aquafacture.backend.domain.TenantSettings;
import com.aquafacture.backend.tenant.Tenant;
import com.aquafacture.backend.web.dto.ReportDtos;
import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.ColumnText;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfPageEventHelper;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

/**
 * Génération du rapport mensuel de consommation au format PDF.
 *
 * <p>Le document reprend l'identité de l'organisation (nom, coordonnées, couleur d'accent)
 * et présente, pour un mois donné, la consommation et la situation financière de chaque
 * client, suivies des totaux. Il peut être généré à la demande depuis l'écran Rapports.</p>
 */
@Service
public class ReportPdfService {

    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final Font TITLE = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 17);
    private static final Font SUBTITLE = FontFactory.getFont(FontFactory.HELVETICA, 10);
    private static final Font BODY = FontFactory.getFont(FontFactory.HELVETICA, 9);
    private static final Font BODY_BOLD = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9);
    private static final Font SMALL = FontFactory.getFont(FontFactory.HELVETICA, 7);
    private static final Font LABEL = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8);

    /**
     * @param year     année du rapport
     * @param month    mois (1 à 12)
     * @param rows     consommation mensuelle, client par client
     * @param tenant   organisation émettrice
     * @param settings paramètres de personnalisation
     * @return le contenu du fichier PDF
     */
    public byte[] renderMonthlyReport(int year,
                                      int month,
                                      List<ReportDtos.ConsumerMonthlyConsumption> rows,
                                      Tenant tenant,
                                      TenantSettings settings) {
        boolean english = "en".equalsIgnoreCase(settings.getLanguage());
        Locale locale = english ? Locale.ENGLISH : Locale.FRENCH;
        YearMonth period = YearMonth.of(year, month);
        String periodLabel = capitalize(period.atDay(1)
                .format(DateTimeFormatter.ofPattern("MMMM yyyy", locale)));

        ByteArrayOutputStream output = new ByteArrayOutputStream();
        Document document = new Document(PageSize.A4, 36, 36, 42, 46);
        PdfWriter writer = PdfWriter.getInstance(document, output);
        writer.setPageEvent(new PageFooter(
                english ? "AquaFacture — monthly consumption report" : "AquaFacture — rapport mensuel de consommation",
                periodLabel));
        document.addTitle((english ? "Monthly report " : "Rapport mensuel ") + periodLabel);
        document.addCreator("AquaFacture");
        document.open();

        Color accent = parseColor(settings.getAccentColor());
        Color soft = blend(accent, Color.WHITE, 0.9f);

        document.add(header(tenant, periodLabel, english, accent));
        document.add(spacer());
        document.add(rule(accent));
        document.add(spacer());
        document.add(summary(rows, settings, english, accent, soft));
        document.add(spacer());
        document.add(table(rows, settings, english, accent, soft));
        document.add(spacer());
        document.add(footer(settings, english));

        document.close();
        return output.toByteArray();
    }

    // ------------------------------------------------------------------ Blocs

    private Element header(Tenant tenant, String periodLabel, boolean english, Color accent) {
        PdfPTable table = new PdfPTable(new float[]{1.25f, 1});
        table.setWidthPercentage(100);

        PdfPCell left = new PdfPCell();
        left.setPadding(0);
        left.setBorderWidth(0);
        Paragraph name = new Paragraph(tenant.getName(), FontFactory.getFont(FontFactory.HELVETICA_BOLD, 13, Font.NORMAL, accent));
        name.setSpacingAfter(2);
        left.addElement(name);
        if (tenant.getLegalName() != null && !tenant.getLegalName().isBlank()
                && !tenant.getLegalName().equalsIgnoreCase(tenant.getName())) {
            left.addElement(new Paragraph(tenant.getLegalName(), SUBTITLE));
        }
        if (tenant.getAddress() != null && !tenant.getAddress().isBlank()) {
            left.addElement(new Paragraph(tenant.getAddress(), SUBTITLE));
        }
        StringBuilder contact = new StringBuilder();
        if (tenant.getPhone() != null && !tenant.getPhone().isBlank()) {
            contact.append(english ? "Tel. " : "Tél. ").append(tenant.getPhone());
        }
        if (tenant.getEmail() != null && !tenant.getEmail().isBlank()) {
            if (contact.length() > 0) {
                contact.append("  •  ");
            }
            contact.append(tenant.getEmail());
        }
        if (contact.length() > 0) {
            left.addElement(new Paragraph(contact.toString(), SUBTITLE));
        }

        PdfPCell right = new PdfPCell();
        right.setPadding(0);
        right.setBorderWidth(0);
        Paragraph title = new Paragraph(english ? "MONTHLY REPORT" : "RAPPORT MENSUEL", TITLE);
        title.setAlignment(Element.ALIGN_RIGHT);
        title.setSpacingAfter(2);
        right.addElement(title);
        Paragraph subtitle = new Paragraph(
                english ? "Water consumption of all customers" : "Consommation d'eau de tous les clients",
                FontFactory.getFont(FontFactory.HELVETICA, 9));
        subtitle.setAlignment(Element.ALIGN_RIGHT);
        subtitle.setSpacingAfter(3);
        right.addElement(subtitle);
        Paragraph period = new Paragraph(periodLabel,
                FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, Font.NORMAL, accent));
        period.setAlignment(Element.ALIGN_RIGHT);
        period.setSpacingAfter(3);
        right.addElement(period);
        Paragraph generated = new Paragraph(
                (english ? "Generated on " : "Généré le ")
                        + LocalDate.now().format(DATE), SMALL);
        generated.setAlignment(Element.ALIGN_RIGHT);
        right.addElement(generated);

        table.addCell(left);
        table.addCell(right);
        return table;
    }

    private Element summary(List<ReportDtos.ConsumerMonthlyConsumption> rows,
                            TenantSettings settings,
                            boolean english,
                            Color accent,
                            Color soft) {
        BigDecimal consumption = sum(rows, ReportDtos.ConsumerMonthlyConsumption::consumption);
        BigDecimal billed = sum(rows, ReportDtos.ConsumerMonthlyConsumption::billedAmount);
        BigDecimal collected = sum(rows, ReportDtos.ConsumerMonthlyConsumption::paidAmount);
        BigDecimal balance = sum(rows, ReportDtos.ConsumerMonthlyConsumption::balance);

        PdfPTable table = new PdfPTable(new float[]{1, 1, 1, 1, 1});
        table.setWidthPercentage(100);

        table.addCell(summaryCell(english ? "CUSTOMERS" : "CLIENTS",
                String.valueOf(rows.size()), accent, soft));
        table.addCell(summaryCell(english ? "CONSUMPTION" : "CONSOMMATION",
                MoneyUtils.formatQuantity(consumption) + " " + settings.getWaterUnitLabel(), accent, soft));
        table.addCell(summaryCell(english ? "BILLED" : "FACTURÉ",
                MoneyUtils.formatAmount(billed) + " " + settings.getCurrency(), accent, soft));
        table.addCell(summaryCell(english ? "COLLECTED" : "ENCAISSÉ",
                MoneyUtils.formatAmount(collected) + " " + settings.getCurrency(), accent, soft));
        table.addCell(summaryCell(english ? "OUTSTANDING" : "RESTE DÛ",
                MoneyUtils.formatAmount(balance) + " " + settings.getCurrency(), accent, soft));
        return table;
    }

    private static PdfPCell summaryCell(String label, String value, Color accent, Color soft) {
        PdfPCell cell = new PdfPCell();
        cell.setPadding(8);
        cell.setBackgroundColor(soft);
        cell.setBorderColor(blend(accent, Color.WHITE, 0.75f));
        cell.setBorderWidth(0.5f);
        Paragraph labelParagraph = new Paragraph(label, LABEL);
        labelParagraph.setSpacingAfter(3);
        cell.addElement(labelParagraph);
        cell.addElement(new Paragraph(value, FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, Font.NORMAL, accent)));
        return cell;
    }

    private Element table(List<ReportDtos.ConsumerMonthlyConsumption> rows,
                          TenantSettings settings,
                          boolean english,
                          Color accent,
                          Color soft) {
        PdfPTable table = new PdfPTable(new float[]{0.95f, 2.95f, 1.6f, 1.5f, 1.5f, 1.5f});
        table.setWidthPercentage(100);
        table.setHeaderRows(1);

        Font headerFont = new Font(Font.HELVETICA, 7.5f, Font.BOLD, Color.WHITE);
        addHeader(table, english ? "CODE" : "CODE", headerFont, accent, Element.ALIGN_LEFT);
        addHeader(table, english ? "CUSTOMER" : "CLIENT", headerFont, accent, Element.ALIGN_LEFT);
        addHeader(table, english ? "CONSUMPTION" : "CONSOMMATION", headerFont, accent, Element.ALIGN_RIGHT);
        addHeader(table, english ? "BILLED" : "FACTURÉ", headerFont, accent, Element.ALIGN_RIGHT);
        addHeader(table, english ? "COLLECTED" : "ENCAISSÉ", headerFont, accent, Element.ALIGN_RIGHT);
        addHeader(table, english ? "BALANCE" : "SOLDE", headerFont, accent, Element.ALIGN_RIGHT);

        int index = 0;
        for (ReportDtos.ConsumerMonthlyConsumption row : rows) {
            Color background = index++ % 2 == 0 ? Color.WHITE : soft;
            addBody(table, row.code() == null ? "" : row.code(), background, Element.ALIGN_LEFT, false);
            addBody(table, row.consumerName(), background, Element.ALIGN_LEFT, true);
            addBody(table, MoneyUtils.formatQuantity(row.consumption()) + " " + settings.getWaterUnitLabel(),
                    background, Element.ALIGN_RIGHT, false);
            addBody(table, MoneyUtils.formatAmount(row.billedAmount()), background, Element.ALIGN_RIGHT, false);
            addBody(table, MoneyUtils.formatAmount(row.paidAmount()), background, Element.ALIGN_RIGHT, false);
            addBody(table, MoneyUtils.formatAmount(row.balance()), background, Element.ALIGN_RIGHT, true);
        }

        BigDecimal consumption = sum(rows, ReportDtos.ConsumerMonthlyConsumption::consumption);
        BigDecimal billed = sum(rows, ReportDtos.ConsumerMonthlyConsumption::billedAmount);
        BigDecimal collected = sum(rows, ReportDtos.ConsumerMonthlyConsumption::paidAmount);
        BigDecimal balance = sum(rows, ReportDtos.ConsumerMonthlyConsumption::balance);

        addTotal(table, english ? "TOTAL" : "TOTAL", Element.ALIGN_LEFT);
        addTotal(table, "", Element.ALIGN_LEFT);
        addTotal(table, MoneyUtils.formatQuantity(consumption) + " " + settings.getWaterUnitLabel(), Element.ALIGN_RIGHT);
        addTotal(table, MoneyUtils.formatAmount(billed), Element.ALIGN_RIGHT);
        addTotal(table, MoneyUtils.formatAmount(collected), Element.ALIGN_RIGHT);
        addTotal(table, MoneyUtils.formatAmount(balance), Element.ALIGN_RIGHT);

        return table;
    }

    private Element footer(TenantSettings settings, boolean english) {
        StringBuilder text = new StringBuilder();
        text.append(english
                ? "Amounts are expressed in " + settings.getCurrency()
                + ". Consumption is expressed in " + settings.getWaterUnitLabel() + "."
                : "Les montants sont exprimés en " + settings.getCurrency()
                + ". La consommation est exprimée en " + settings.getWaterUnitLabel() + ".");
        if (settings.getInvoiceFooter() != null && !settings.getInvoiceFooter().isBlank()) {
            text.append(' ').append(settings.getInvoiceFooter());
        }
        Paragraph paragraph = new Paragraph(text.toString(), SMALL);
        paragraph.setAlignment(Element.ALIGN_CENTER);
        paragraph.setSpacingBefore(10);
        return paragraph;
    }

    // ------------------------------------------------------------------ Utilitaires

    private static void addHeader(PdfPTable table, String text, Font font, Color accent, int alignment) {
        PdfPCell cell = new PdfPCell(new Phrase(text, font));
        cell.setBackgroundColor(accent);
        cell.setPadding(6);
        cell.setHorizontalAlignment(alignment);
        cell.setBorderWidth(0);
        table.addCell(cell);
    }

    private static void addBody(PdfPTable table, String text, Color background, int alignment, boolean bold) {
        PdfPCell cell = new PdfPCell(new Phrase(text == null ? "" : text, bold ? BODY_BOLD : BODY));
        cell.setBackgroundColor(background);
        cell.setPadding(5);
        cell.setHorizontalAlignment(alignment);
        cell.setBorderColor(new Color(226, 232, 235));
        cell.setBorderWidthBottom(0.4f);
        cell.setBorderWidthTop(0);
        cell.setBorderWidthLeft(0);
        cell.setBorderWidthRight(0);
        table.addCell(cell);
    }

    private static void addTotal(PdfPTable table, String text, int alignment) {
        PdfPCell cell = new PdfPCell(new Phrase(text, BODY_BOLD));
        cell.setBackgroundColor(new Color(236, 241, 243));
        cell.setPadding(6);
        cell.setHorizontalAlignment(alignment);
        cell.setBorderWidth(0);
        table.addCell(cell);
    }

    private static Element rule(Color accent) {
        PdfPTable table = new PdfPTable(1);
        table.setWidthPercentage(100);
        PdfPCell cell = new PdfPCell(new Phrase(" "));
        cell.setBackgroundColor(accent);
        cell.setBorder(Rectangle.NO_BORDER);
        cell.setFixedHeight(3);
        table.addCell(cell);
        return table;
    }

    private static Element spacer() {
        Paragraph paragraph = new Paragraph(" ", BODY);
        paragraph.setSpacingAfter(6);
        return paragraph;
    }

    private static BigDecimal sum(List<ReportDtos.ConsumerMonthlyConsumption> rows,
                                  java.util.function.Function<ReportDtos.ConsumerMonthlyConsumption, BigDecimal> value) {
        return rows.stream()
                .map(value)
                .filter(java.util.Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private static String capitalize(String value) {
        if (value == null || value.isBlank()) {
            return value;
        }
        return Character.toUpperCase(value.charAt(0)) + value.substring(1);
    }

    private static Color blend(Color color, Color background, float backgroundWeight) {
        float colorWeight = 1f - backgroundWeight;
        return new Color(
                Math.round(color.getRed() * colorWeight + background.getRed() * backgroundWeight),
                Math.round(color.getGreen() * colorWeight + background.getGreen() * backgroundWeight),
                Math.round(color.getBlue() * colorWeight + background.getBlue() * backgroundWeight));
    }

    private static Color parseColor(String hex) {
        if (hex == null || hex.isBlank()) {
            return new Color(14, 124, 134);
        }
        try {
            String value = hex.replace("#", "");
            if (value.length() != 6) {
                return new Color(14, 124, 134);
            }
            return new Color(Integer.parseInt(value.substring(0, 2), 16),
                    Integer.parseInt(value.substring(2, 4), 16),
                    Integer.parseInt(value.substring(4, 6), 16));
        } catch (NumberFormatException exception) {
            return new Color(14, 124, 134);
        }
    }

    /** Pied de page discret avec le numéro de page. */
    private static final class PageFooter extends PdfPageEventHelper {

        private final String text;
        private final String period;

        private PageFooter(String text, String period) {
            this.text = text;
            this.period = period;
        }

        @Override
        public void onEndPage(PdfWriter writer, Document document) {
            ColumnText.showTextAligned(writer.getDirectContent(), Element.ALIGN_LEFT,
                    new Phrase(text + " — " + period, SMALL), 36, 24, 0);
            ColumnText.showTextAligned(writer.getDirectContent(), Element.ALIGN_RIGHT,
                    new Phrase("Page " + writer.getPageNumber(), SMALL),
                    PageSize.A4.getWidth() - 36, 24, 0);
        }
    }
}

package com.aquafacture.backend.pdf;

import com.aquafacture.backend.common.util.MoneyUtils;
import com.aquafacture.backend.domain.InvoiceLineType;
import com.aquafacture.backend.domain.TenantSettings;
import com.aquafacture.backend.tenant.Tenant;
import com.aquafacture.backend.web.dto.InvoiceDtos;
import com.aquafacture.backend.web.dto.PaymentDtos;
import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * Génération de la facture imprimable au format PDF (A4).
 *
 * <p>La mise en page reprend l'identité de l'organisation : bandeau coloré (couleur
 * d'accent paramétrable), logo, coordonnées, mentions légales et pied de page
 * personnalisables.</p>
 */
@Service
public class InvoicePdfService {

    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter MONTH = DateTimeFormatter.ofPattern("MMMM yyyy", java.util.Locale.FRENCH);

    private static final Font TITLE = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18);
    private static final Font SUBTITLE = FontFactory.getFont(FontFactory.HELVETICA, 10);
    private static final Font LABEL = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8);
    private static final Font BODY = FontFactory.getFont(FontFactory.HELVETICA, 9);
    private static final Font BODY_BOLD = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9);
    private static final Font SMALL = FontFactory.getFont(FontFactory.HELVETICA, 7);

    /**
     * @param invoice  facture à imprimer
     * @param tenant   organisation émettrice
     * @param settings paramètres de personnalisation
     * @return le contenu du fichier PDF
     */
    public byte[] renderInvoice(InvoiceDtos.InvoiceDetail invoice, Tenant tenant, TenantSettings settings) {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        Document document = new Document(PageSize.A4, 36, 36, 42, 42);

        PdfWriter.getInstance(document, output);
        document.addTitle("Facture " + (invoice.number() == null ? "brouillon" : invoice.number()));
        document.addCreator("AquaFacture");
        document.open();

        Color accent = parseColor(settings.getAccentColor());

        document.add(header(tenant, invoice, accent));
        document.add(Spacer(8));
        document.add(parties(invoice, tenant, settings));
        document.add(Spacer(10));
        document.add(period(invoice, settings));
        document.add(Spacer(10));
        document.add(lines(invoice, settings));
        document.add(Spacer(10));
        document.add(totals(invoice, settings));
        document.add(Spacer(14));
        document.add(payments(invoice, settings));
        document.add(Spacer(10));
        document.add(footer(settings));

        document.close();
        return output.toByteArray();
    }

    // ------------------------------------------------------------------ Blocs

    private Element header(Tenant tenant, InvoiceDtos.InvoiceDetail invoice, Color accent) {
        PdfPTable table = new PdfPTable(new float[]{1, 1});
        table.setWidthPercentage(100);
        table.setSpacingAfter(6);

        PdfPCell left = new PdfPCell();
        left.setPadding(0);
        left.setBorderWidth(0);
        Paragraph name = new Paragraph(tenant.getName(), FontFactory.getFont(FontFactory.HELVETICA_BOLD, 13));
        name.setSpacingAfter(2);
        left.addElement(name);
        if (tenant.getLegalName() != null && !tenant.getLegalName().isBlank()) {
            left.addElement(new Paragraph(tenant.getLegalName(), SUBTITLE));
        }
        if (tenant.getAddress() != null && !tenant.getAddress().isBlank()) {
            left.addElement(new Paragraph(tenant.getAddress(), SUBTITLE));
        }
        StringBuilder contact = new StringBuilder();
        if (tenant.getPhone() != null && !tenant.getPhone().isBlank()) {
            contact.append("Tél. ").append(tenant.getPhone());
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
        right.setHorizontalAlignment(Element.ALIGN_RIGHT);
        Paragraph title = new Paragraph("FACTURE D'EAU", TITLE);
        title.setAlignment(Element.ALIGN_RIGHT);
        title.setSpacingAfter(2);
        right.addElement(title);
        Paragraph number = new Paragraph(
                invoice.number() == null ? "Brouillon" : invoice.number(),
                FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12));
        number.setAlignment(Element.ALIGN_RIGHT);
        number.setSpacingAfter(4);
        right.addElement(number);
        right.addElement(rightAligned("Émise le " + invoice.issueDate().format(DATE), SUBTITLE));
        right.addElement(rightAligned("Échéance le " + invoice.dueDate().format(DATE), SUBTITLE));
        right.addElement(rightAligned("Statut : " + statusLabel(invoice), SUBTITLE));

        table.addCell(left);
        table.addCell(right);

        return table;
    }

    private Element parties(InvoiceDtos.InvoiceDetail invoice, Tenant tenant, TenantSettings settings) {
        PdfPTable table = new PdfPTable(new float[]{1, 1});
        table.setWidthPercentage(100);

        StringBuilder client = new StringBuilder();
        client.append(invoice.consumerName() == null ? "" : invoice.consumerName()).append('\n');
        if (invoice.consumerAddress() != null && !invoice.consumerAddress().isBlank()) {
            client.append(invoice.consumerAddress()).append('\n');
        }
        if (invoice.consumerDistrict() != null && !invoice.consumerDistrict().isBlank()) {
            client.append(invoice.consumerDistrict()).append('\n');
        }
        if (invoice.consumerPhone() != null && !invoice.consumerPhone().isBlank()) {
            client.append("Tél. ").append(invoice.consumerPhone()).append('\n');
        }
        client.append("Code client : ").append(invoice.consumerCode() == null ? "-" : invoice.consumerCode());

        StringBuilder meter = new StringBuilder();
        meter.append("Compteur : ")
                .append(invoice.meterSerialNumber() == null ? "-" : invoice.meterSerialNumber()).append('\n');
        if (invoice.previousIndex() != null && invoice.currentIndex() != null) {
            meter.append("Index précédent : ").append(MoneyUtils.formatAmount(invoice.previousIndex())).append('\n');
            meter.append("Index actuel : ").append(MoneyUtils.formatAmount(invoice.currentIndex())).append('\n');
            meter.append("Consommation : ")
                    .append(MoneyUtils.formatQuantity(invoice.consumption()))
                    .append(' ').append(settings.getWaterUnitLabel());
        }

        table.addCell(block("FACTURÉ À", client.toString()));
        table.addCell(block("DÉTAIL DU COMPTEUR", meter.toString()));
        return table;
    }

    private Element period(InvoiceDtos.InvoiceDetail invoice, TenantSettings settings) {
        String text = invoice.periodStart() == null
                ? "Période non précisée"
                : "Période de consommation : du " + invoice.periodStart().format(DATE)
                + " au " + (invoice.periodEnd() == null ? "?" : invoice.periodEnd().format(DATE));

        PdfPTable table = new PdfPTable(1);
        table.setWidthPercentage(100);
        PdfPCell cell = new PdfPCell(new Phrase(text, BODY));
        cell.setPadding(6);
        cell.setBackgroundColor(new Color(245, 247, 249));
        table.addCell(cell);
        return table;
    }

    private Element lines(InvoiceDtos.InvoiceDetail invoice, TenantSettings settings) {
        PdfPTable table = new PdfPTable(new float[]{4.2f, 1.3f, 1.5f, 1.8f});
        table.setWidthPercentage(100);

        addHeaderCell(table, "DÉSIGNATION");
        addHeaderCell(table, "QTÉ");
        addHeaderCell(table, "P.U.");
        addHeaderCell(table, "MONTANT");

        for (InvoiceDtos.InvoiceLineDto line : invoice.lines()) {
            PdfPCell designation = new PdfPCell(new Phrase(line.designation(), BODY));
            designation.setPadding(5);
            table.addCell(designation);

            PdfPCell quantity = new PdfPCell(new Phrase(MoneyUtils.formatQuantity(line.quantity()), BODY));
            quantity.setPadding(5);
            quantity.setHorizontalAlignment(Element.ALIGN_RIGHT);
            table.addCell(quantity);

            PdfPCell unitPrice = new PdfPCell(new Phrase(MoneyUtils.formatAmount(line.unitPrice()), BODY));
            unitPrice.setPadding(5);
            unitPrice.setHorizontalAlignment(Element.ALIGN_RIGHT);
            table.addCell(unitPrice);

            PdfPCell amount = new PdfPCell(new Phrase(MoneyUtils.formatAmount(line.amount()), BODY_BOLD));
            amount.setPadding(5);
            amount.setHorizontalAlignment(Element.ALIGN_RIGHT);
            table.addCell(amount);
        }

        if (invoice.penaltyPeriods() > 0 && invoice.penaltyAmount() != null
                && invoice.penaltyAmount().signum() > 0) {
            PdfPCell designation = new PdfPCell(new Phrase(
                    "Pénalité de retard (" + invoice.penaltyPeriods() + " période(s) de "
                            + "10 jours — " + MoneyUtils.formatPercent(invoice.penaltyRate()) + ")", BODY));
            designation.setPadding(5);
            table.addCell(designation);
            table.addCell(emptyCell());
            table.addCell(emptyCell());
            PdfPCell amount = new PdfPCell(new Phrase(MoneyUtils.formatAmount(invoice.penaltyAmount()), BODY_BOLD));
            amount.setPadding(5);
            amount.setHorizontalAlignment(Element.ALIGN_RIGHT);
            table.addCell(amount);
        }

        return table;
    }

    private Element totals(InvoiceDtos.InvoiceDetail invoice, TenantSettings settings) {
        PdfPTable table = new PdfPTable(new float[]{2.6f, 1.4f});
        table.setWidthPercentage(45);
        table.setHorizontalAlignment(Element.ALIGN_RIGHT);

        BigDecimal baseTotal = invoice.subtotal().add(invoice.taxAmount());

        addTotalRow(table, "Sous-total", MoneyUtils.formatAmount(invoice.subtotal()), false);
        if (invoice.taxAmount().signum() != 0) {
            addTotalRow(table, "Taxe (" + MoneyUtils.formatPercent(invoice.taxRate()) + ")",
                    MoneyUtils.formatAmount(invoice.taxAmount()), false);
        }
        addTotalRow(table, "Total facture", MoneyUtils.formatAmount(baseTotal), true);
        if (invoice.penaltyAmount() != null && invoice.penaltyAmount().signum() > 0) {
            addTotalRow(table, "Pénalités de retard", MoneyUtils.formatAmount(invoice.penaltyAmount()), false);
        }
        addTotalRow(table, "Montant à payer", MoneyUtils.formatAmount(invoice.subtotal()
                .add(invoice.taxAmount())
                .add(invoice.penaltyAmount() == null ? BigDecimal.ZERO : invoice.penaltyAmount())), true);
        if (invoice.amountPaid().signum() > 0) {
            addTotalRow(table, "Déjà réglé", "-" + MoneyUtils.formatAmount(invoice.amountPaid()), false);
        }
        addTotalRow(table, "Solde à payer", MoneyUtils.formatAmount(invoice.balance()), true);

        return table;
    }

    private Element payments(InvoiceDtos.InvoiceDetail invoice, TenantSettings settings) {
        if (invoice.payments().isEmpty()) {
            return new Paragraph("", SMALL);
        }
        PdfPTable table = new PdfPTable(new float[]{1.3f, 1.4f, 1.6f});
        table.setWidthPercentage(100);
        addHeaderCell(table, "REÇU N°");
        addHeaderCell(table, "DATE");
        addHeaderCell(table, "MONTANT");
        for (PaymentDtos.PaymentSummary payment : invoice.payments()) {
            PdfPCell receipt = new PdfPCell(new Phrase(payment.receiptNumber(), BODY));
            receipt.setPadding(4);
            table.addCell(receipt);
            PdfPCell date = new PdfPCell(new Phrase(payment.paymentDate().format(DATE), BODY));
            date.setPadding(4);
            table.addCell(date);
            PdfPCell amount = new PdfPCell(new Phrase(MoneyUtils.formatAmount(payment.amount()), BODY));
            amount.setPadding(4);
            amount.setHorizontalAlignment(Element.ALIGN_RIGHT);
            table.addCell(amount);
        }
        return table;
    }

    private Element footer(TenantSettings settings) {
        StringBuilder text = new StringBuilder();
        if (settings.getInvoiceNote() != null && !settings.getInvoiceNote().isBlank()) {
            text.append(settings.getInvoiceNote()).append('\n');
        }
        text.append("Montants en ")
                .append(settings.getCurrency())
                .append(". Facture payable au plus tard le ")
                .append("date limite indiquée ; au-delà, des pénalités de retard sont appliquées par période de ")
                .append(settings.getPenaltyPeriods())
                .append(" jours.");
        if (settings.getInvoiceFooter() != null && !settings.getInvoiceFooter().isBlank()) {
            text.append('\n').append(settings.getInvoiceFooter());
        }

        Paragraph paragraph = new Paragraph(text.toString(), SMALL);
        paragraph.setAlignment(Element.ALIGN_CENTER);
        paragraph.setSpacingBefore(12);
        return paragraph;
    }

    // ------------------------------------------------------------------ Utilitaires

    private static PdfPCell block(String title, String content) {
        PdfPCell cell = new PdfPCell();
        cell.setPadding(8);
        cell.setBorder(Rectangle.NO_BORDER);
        cell.setBackgroundColor(new Color(248, 249, 250));
        cell.addElement(new Phrase(title, LABEL));
        cell.addElement(new Phrase(content, BODY));
        return cell;
    }

    private static Paragraph rightAligned(String text, Font font) {
        Paragraph paragraph = new Paragraph(text, font);
        paragraph.setAlignment(Element.ALIGN_RIGHT);
        paragraph.setSpacingAfter(1);
        return paragraph;
    }

    private static void addHeaderCell(PdfPTable table, String text) {
        PdfPCell cell = new PdfPCell(new Phrase(text, LABEL));
        cell.setBackgroundColor(new Color(232, 236, 240));
        cell.setPadding(6);
        cell.setHorizontalAlignment(Element.ALIGN_RIGHT);
        table.addCell(cell);
    }

    private static PdfPCell emptyCell() {
        PdfPCell cell = new PdfPCell(new Phrase("", BODY));
        cell.setPadding(5);
        return cell;
    }

    private static void addTotalRow(PdfPTable table, String label, String value, boolean bold) {
        PdfPCell labelCell = new PdfPCell(new Phrase(label, bold ? BODY_BOLD : BODY));
        labelCell.setPadding(4);
        labelCell.setBorderWidth(0);
        table.addCell(labelCell);

        PdfPCell valueCell = new PdfPCell(new Phrase(value, bold ? BODY_BOLD : BODY));
        valueCell.setPadding(4);
        valueCell.setBorderWidth(0);
        valueCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
        table.addCell(valueCell);
    }

    private static Element Spacer(int height) {
        return new Paragraph(" " + "\n", BODY);
    }

    private static String statusLabel(InvoiceDtos.InvoiceDetail invoice) {
        return switch (invoice.status()) {
            case DRAFT -> "Brouillon";
            case PENDING_PAYMENT -> "À payer";
            case PAID -> "Payée";
            case OVERDUE -> "Impayée";
            case CANCELLED -> "Annulée";
        };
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
}

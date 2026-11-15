package com.aquafacture.backend.pdf;

import com.aquafacture.backend.common.util.MoneyUtils;
import com.aquafacture.backend.domain.TenantSettings;
import com.aquafacture.backend.tenant.Tenant;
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

import java.io.ByteArrayOutputStream;
import java.time.format.DateTimeFormatter;

/**
 * Génération du reçu de règlement imprimable.
 */
@Service
public class ReceiptPdfService {

    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private static final Font TITLE = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16);
    private static final Font BODY = FontFactory.getFont(FontFactory.HELVETICA, 9);
    private static final Font BODY_BOLD = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10);
    private static final Font SMALL = FontFactory.getFont(FontFactory.HELVETICA, 7);

    public byte[] renderReceipt(PaymentDtos.PaymentSummary payment, Tenant tenant, TenantSettings settings) {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        Document document = new Document(PageSize.A5, 30, 30, 30, 30);
        PdfWriter.getInstance(document, output);
        document.open();

        Paragraph title = new Paragraph("REÇU DE RÈGLEMENT", TITLE);
        title.setAlignment(Element.ALIGN_CENTER);
        document.add(title);

        Paragraph org = new Paragraph(tenant.getName(), BODY_BOLD);
        org.setAlignment(Element.ALIGN_CENTER);
        document.add(org);

        if (tenant.getAddress() != null && !tenant.getAddress().isBlank()) {
            Paragraph address = new Paragraph(tenant.getAddress(), SMALL);
            address.setAlignment(Element.ALIGN_CENTER);
            document.add(address);
        }

        document.add(new Paragraph(" "));

        PdfPTable table = new PdfPTable(2);
        table.setWidthPercentage(100);
        row(table, "Reçu n°", payment.receiptNumber());
        row(table, "Date", payment.paymentDate().format(DATE));
        row(table, "Client", payment.consumerName() == null ? "-" : payment.consumerName());
        row(table, "Facture", payment.invoiceNumber() == null ? "-" : payment.invoiceNumber());
        row(table, "Mode de règlement", methodLabel(payment.method()));
        row(table, "Montant encaissé", MoneyUtils.format(payment.amount(), settings.getCurrency()));
        if (payment.reference() != null && !payment.reference().isBlank()) {
            row(table, "Référence", payment.reference());
        }
        document.add(table);

        Paragraph thanks = new Paragraph("Nous vous remercions de votre règlement.", SMALL);
        thanks.setAlignment(Element.ALIGN_CENTER);
        thanks.setSpacingBefore(16);
        document.add(thanks);

        if (settings.getInvoiceFooter() != null && !settings.getInvoiceFooter().isBlank()) {
            Paragraph footer = new Paragraph(settings.getInvoiceFooter(), SMALL);
            footer.setAlignment(Element.ALIGN_CENTER);
            document.add(footer);
        }

        document.close();
        return output.toByteArray();
    }

    private static void row(PdfPTable table, String label, String value) {
        PdfPCell labelCell = new PdfPCell(new Phrase(label, BODY));
        labelCell.setPadding(4);
        labelCell.setBorderWidth(0);
        table.addCell(labelCell);

        PdfPCell valueCell = new PdfPCell(new Phrase(value, BODY_BOLD));
        valueCell.setPadding(4);
        valueCell.setBorderWidth(0);
        table.addCell(valueCell);
    }

    private static String methodLabel(com.aquafacture.backend.domain.PaymentMethod method) {
        return method == null ? "-" : method.getLabel();
    }
}

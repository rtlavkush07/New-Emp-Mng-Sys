package com.example.server.service;

import com.example.server.model.User;
import com.itextpdf.text.*;
import com.itextpdf.text.Font;
import com.itextpdf.text.pdf.*;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import java.io.ByteArrayOutputStream;
import java.util.List;

@Service
public class ExportService {

    // PDF Logic using iText
    public byte[] exportEmployeesToPdf(List<User> employees) throws Exception {
        Document document = new Document(PageSize.A4.rotate());
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        PdfWriter.getInstance(document, out);
        document.open();

        Font font = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18, BaseColor.BLUE);
        document.add(new Paragraph("Employee Directory", font));
        document.add(new Paragraph(" ")); // Spacer

        PdfPTable table = new PdfPTable(12);
        table.setWidthPercentage(100);
        
        // Headers
        table.addCell("Employee ID");
        table.addCell("First Name");
        table.addCell("Last Name");
        table.addCell("Username");
        table.addCell("Email");
        table.addCell("DOB");
        table.addCell("Contact");
        table.addCell("Location");
        table.addCell("Gender");
        table.addCell("Role");
        table.addCell("Manager ID");
        table.addCell("Approved");
        table.addCell("Profile Pic");

        for (User emp : employees) {
            table.addCell(valueOrDash(emp.getEmpId()));
            table.addCell(valueOrDash(emp.getFirstName()));
            table.addCell(valueOrDash(emp.getLastName()));
            table.addCell(valueOrDash(emp.getUsername()));
            table.addCell(valueOrDash(emp.getEmail()));
            table.addCell(valueOrDash(emp.getDob()));
            table.addCell(valueOrDash(emp.getContactNumber()));
            table.addCell(valueOrDash(emp.getLocation()));
            table.addCell(valueOrDash(emp.getGender()));
            table.addCell(emp.getRole() != null ? emp.getRole().toString() : "-");
            table.addCell(emp.getManagerId() != null ? String.valueOf(emp.getManagerId()) : "-");
            table.addCell(Boolean.TRUE.equals(emp.getApproved()) ? "Yes" : "No");
            table.addCell(emp.getProfilePic() != null && !emp.getProfilePic().isBlank() ? "Yes" : "No");
        }

        document.add(table);
        document.close();
        return out.toByteArray();
    }

    // Excel Logic using Apache POI
    public byte[] exportEmployeesToExcel(List<User> employees) throws Exception {
        Workbook workbook = new XSSFWorkbook();
        Sheet sheet = workbook.createSheet("Employees");
        ByteArrayOutputStream out = new ByteArrayOutputStream();

        String[] headers = {
                "Employee ID", "First Name", "Last Name", "Username", "Email", "DOB",
                "Contact Number", "Location", "Gender", "Role", "Manager ID",
                "Approved", "Removal Requested", "Profile Pic URL"
        };
        Row headerRow = sheet.createRow(0);

        for (int i = 0; i < headers.length; i++) {
            Cell cell = headerRow.createCell(i);
            cell.setCellValue(headers[i]);
        }

        int rowIdx = 1;
        for (User emp : employees) {
            Row row = sheet.createRow(rowIdx++);
            row.createCell(0).setCellValue(valueOrDash(emp.getEmpId()));
            row.createCell(1).setCellValue(valueOrDash(emp.getFirstName()));
            row.createCell(2).setCellValue(valueOrDash(emp.getLastName()));
            row.createCell(3).setCellValue(valueOrDash(emp.getUsername()));
            row.createCell(4).setCellValue(valueOrDash(emp.getEmail()));
            row.createCell(5).setCellValue(valueOrDash(emp.getDob()));
            row.createCell(6).setCellValue(valueOrDash(emp.getContactNumber()));
            row.createCell(7).setCellValue(valueOrDash(emp.getLocation()));
            row.createCell(8).setCellValue(valueOrDash(emp.getGender()));
            row.createCell(9).setCellValue(emp.getRole() != null ? emp.getRole().toString() : "-");
            row.createCell(10).setCellValue(emp.getManagerId() != null ? String.valueOf(emp.getManagerId()) : "-");
            row.createCell(11).setCellValue(Boolean.TRUE.equals(emp.getApproved()) ? "Yes" : "No");
            row.createCell(12).setCellValue(Boolean.TRUE.equals(emp.getRemovalRequested()) ? "Yes" : "No");
            row.createCell(13).setCellValue(valueOrDash(emp.getProfilePic()));
        }

        for (int index = 0; index < headers.length; index++) {
            sheet.autoSizeColumn(index);
        }

        workbook.write(out);
        workbook.close();
        return out.toByteArray();
    }

    private String valueOrDash(String value) {
        return value != null && !value.isBlank() ? value : "-";
    }
}

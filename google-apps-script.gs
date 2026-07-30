/**
 * Forme Studio - Google Apps Script Web App Deployment Script
 * Spreadsheet ID: 1cZwQ6oiT_SZ-7-k3XYAD2d-RkPrMFsBQ-zJqKyLunWg
 * 
 * Instructions:
 * 1. Open Google Sheet (https://docs.google.com/spreadsheets/d/1cZwQ6oiT_SZ-7-k3XYAD2d-RkPrMFsBQ-zJqKyLunWg/edit)
 * 2. Click Extensions -> Apps Script
 * 3. Replace all code with this script and click Save
 * 4. Click Deploy -> New deployment -> Select type: Web app
 * 5. Execute as: "Me", Who has access: "Anyone"
 * 6. Copy Web app URL and paste into js/google-sheets-service.js
 */

function setupSheetHeaders() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Leads") || ss.insertSheet("Leads");
  
  var headers = [
    "Lead ID",
    "Submission Date",
    "Submission Time",
    "Timestamp",
    "First Name",
    "Last Name",
    "Full Name",
    "Email",
    "Primary Phone",
    "Secondary Phone",
    "Project Type",
    "Budget Range",
    "Location",
    "Timeline",
    "Preferred Contact Method",
    "About Project",
    "Source",
    "Status",
    "Follow-up Date"
  ];
  
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    var headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight("bold");
    headerRange.setBackground("#1C1612");
    headerRange.setFontColor("#F8F6F2");
  }
}

function doPost(e) {
  try {
    setupSheetHeaders();
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("Leads") || ss.getSheets()[0];
    
    var data = {};
    if (e && e.postData && e.postData.contents) {
      data = JSON.parse(e.postData.contents);
    }
    
    var newRow = [
      data.lead_id || data.id || "",
      data.submission_date || data.date || "",
      data.submission_time || data.time || "",
      data.timestamp || "",
      data.first_name || "",
      data.last_name || "",
      data.full_name || data.name || "",
      data.email || "",
      data.primary_phone || data.phone || "",
      data.secondary_phone || "",
      data.project_type || data.type || "",
      data.budget_range || data.budget || "",
      data.location || "",
      data.timeline || "",
      data.preferred_contact || "",
      data.about_project || data.notes || "",
      data.source || "Website",
      data.status || "New",
      data.followup_date || data.followup || ""
    ];
    
    sheet.appendRow(newRow);
    
    return ContentService.createTextOutput(JSON.stringify({
      status: "success",
      message: "Lead inserted into Google Sheet",
      lead_id: data.lead_id || data.id
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      error: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

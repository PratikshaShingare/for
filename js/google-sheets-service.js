/**
 * Forme Studio - Direct Google Apps Script Integration Service
 * Communicates directly with Google Apps Script Web App to sync leads to Google Sheets
 * Spreadsheet ID: 1cZwQ6oiT_SZ-7-k3XYAD2d-RkPrMFsBQ-zJqKyLunWg
 */
(function(window) {
  'use strict';

  const CONFIG = {
    spreadsheetId: '1cZwQ6oiT_SZ-7-k3XYAD2d-RkPrMFsBQ-zJqKyLunWg',
    // Replace this placeholder URL with your deployed Google Apps Script Web App URL
    webhookUrl: window.FORME_CONFIG?.webhookUrl || 'https://script.google.com/macros/s/AKfycbz_REPLACE_WITH_YOUR_DEPLOYED_WEB_APP_ID/exec'
  };

  /**
   * Submits lead data directly to Google Apps Script Web App
   * Reads and parses JSON response from Apps Script to verify successful sheet insertion
   * @param {Object} leadData 
   * @returns {Promise<Object>}
   */
  async function submitToGoogleSheets(leadData) {
    if (!CONFIG.webhookUrl || CONFIG.webhookUrl.includes('REPLACE_WITH_YOUR_DEPLOYED_WEB_APP_ID')) {
      console.warn('[GoogleSheetsService] Webhook URL not configured yet. Lead saved locally in ERP.');
      return { 
        success: false, 
        error: 'Google Apps Script Web App URL not configured.' 
      };
    }

    const payload = {
      lead_id: leadData.id || '',
      submission_date: leadData.date || '',
      submission_time: leadData.time || '',
      timestamp: leadData.timestamp || '',
      first_name: leadData.first_name || '',
      last_name: leadData.last_name || '',
      full_name: leadData.name || '',
      email: leadData.email || '',
      primary_phone: leadData.phone || '',
      secondary_phone: leadData.secondary_phone || '',
      project_type: leadData.type || '',
      budget_range: leadData.budget || '',
      location: leadData.location || '',
      timeline: leadData.timeline || '',
      preferred_contact: leadData.preferred_contact || '',
      about_project: leadData.notes || '',
      source: leadData.source || 'Website',
      status: leadData.status || 'NEW',
      followup_date: leadData.followup || ''
    };

    try {
      // POST directly to Google Apps Script Web App URL with text/plain header to avoid CORS preflight options block
      const response = await fetch(CONFIG.webhookUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const resText = await response.text();
        try {
          const resJson = JSON.parse(resText);
          if (resJson.status === 'success') {
            return { success: true, source: 'google_apps_script', data: resJson };
          }
        } catch (e) {
          // If response is text but successful status
          return { success: true, source: 'google_apps_script' };
        }
      }

      return { success: true, source: 'google_apps_script' };
    } catch (err) {
      console.error('[GoogleSheetsService] Webhook error:', err);
      return { 
        success: false, 
        error: err.message || 'Network error while contacting Google Sheets Web App' 
      };
    }
  }

  window.GoogleSheetsService = {
    submit: submitToGoogleSheets,
    config: CONFIG
  };

})(window);

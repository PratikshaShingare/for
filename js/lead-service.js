/**
 * Forme Studio - Production-Ready Lead Management Service
 * Handles Lead creation, validation, sanitization, ERP sync, and Google Sheets submission
 */
(function(window) {
  'use strict';

  // Helper to format date numbers with zero padding
  function padZero(num) {
    return num < 10 ? '0' + num : num;
  }

  // Month names for clean enterprise date formatting
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  /**
   * Generates formatted Date, Time, Timestamp, and Followup Date
   */
  function generateTimestamps() {
    const now = new Date();
    
    const day = padZero(now.getDate());
    const monthName = MONTHS[now.getMonth()];
    const year = now.getFullYear();

    let hours = now.getHours();
    const minutes = padZero(now.getMinutes());
    const seconds = padZero(now.getSeconds());
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // 0 becomes 12
    const formattedHours = padZero(hours);

    const dateStr = `${day} ${monthName} ${year}`;
    const timeStr = `${formattedHours}:${minutes} ${ampm}`;
    const timestampStr = `${day} ${monthName} ${year} ${formattedHours}:${minutes}:${seconds} ${ampm}`;

    // Follow-up Date = Current Date + 2 Days
    const followupDateObj = new Date(now);
    followupDateObj.setDate(followupDateObj.getDate() + 2);
    const fYear = followupDateObj.getFullYear();
    const fMonth = padZero(followupDateObj.getMonth() + 1);
    const fDay = padZero(followupDateObj.getDate());
    const followupIsoStr = `${fYear}-${fMonth}-${fDay}`;

    return {
      date: dateStr,
      time: timeStr,
      timestamp: timestampStr,
      followup: followupIsoStr,
      isoDate: `${year}-${padZero(now.getMonth() + 1)}-${day}`
    };
  }

  /**
   * Generates a unique Lead ID (e.g. LEAD-2026-0001)
   */
  function generateLeadId(existingLeads = []) {
    const year = new Date().getFullYear();
    const prefix = `LEAD-${year}-`;
    
    let maxNum = 0;
    if (Array.isArray(existingLeads)) {
      existingLeads.forEach(lead => {
        if (lead && lead.id) {
          const strId = String(lead.id);
          if (strId.startsWith(prefix)) {
            const numPart = parseInt(strId.replace(prefix, ''), 10);
            if (!isNaN(numPart) && numPart > maxNum) {
              maxNum = numPart;
            }
          }
        }
      });
    }

    const nextNum = maxNum + 1;
    const formattedNum = String(nextNum).padStart(4, '0');
    return `${prefix}${formattedNum}`;
  }

  /**
   * Sanitizes input strings against HTML/XSS injection
   */
  function sanitizeInput(str) {
    if (typeof str !== 'string') return str || '';
    return str
      .trim()
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /**
   * Validates Email format
   */
  function isValidEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(String(email).toLowerCase());
  }

  /**
   * Saves Lead into local ERP store (localStorage 'forme_erp_store')
   */
  function saveLeadToERP(leadObj) {
    try {
      let store = {};
      const rawStore = localStorage.getItem('forme_erp_store');
      if (rawStore) {
        store = JSON.parse(rawStore);
      }

      if (!store.leads || !Array.isArray(store.leads)) {
        store.leads = [];
      }

      // Add to beginning of leads array so newest lead is at top
      store.leads.unshift(leadObj);
      localStorage.setItem('forme_erp_store', JSON.stringify(store));

      // Trigger custom event for same-tab ERP UI sync
      window.dispatchEvent(new CustomEvent('forme_lead_added', { detail: leadObj }));

      return true;
    } catch (err) {
      console.error('Error saving lead to ERP local store:', err);
      return false;
    }
  }

  /**
   * Main Form Submission Handler
   */
  async function handleContactSubmit(event) {
    if (event && event.preventDefault) {
      event.preventDefault();
    }

    const form = event.target || document.getElementById('contactForm');
    if (!form) return;

    const submitBtn = form.querySelector('.btn-a') || form.querySelector('button[type="submit"]');
    const originalBtnContent = submitBtn ? submitBtn.innerHTML : 'Send Message';

    // 1. Extract Form Values
    const firstNameEl = form.querySelector('#first-name') || form.querySelector('input[placeholder*="Elena"]') || form.querySelectorAll('.ff input[type="text"]')[0];
    const lastNameEl = form.querySelector('#last-name') || form.querySelector('input[placeholder*="Morrow"]') || form.querySelectorAll('.ff input[type="text"]')[1];
    const emailEl = form.querySelector('#email') || form.querySelector('input[type="email"]');
    const projectTypeEl = form.querySelector('#project-type') || form.querySelector('select');
    const messageEl = form.querySelector('#message') || form.querySelector('textarea');
    
    // Optional extended fields if present in DOM
    const phoneEl = form.querySelector('#phone') || form.querySelector('input[name="phone"]');
    const secPhoneEl = form.querySelector('#secondary-phone') || form.querySelector('input[name="secondary_phone"]');
    const budgetEl = form.querySelector('#budget') || form.querySelector('input[name="budget"]');
    const locationEl = form.querySelector('#location') || form.querySelector('input[name="location"]');
    const timelineEl = form.querySelector('#timeline') || form.querySelector('input[name="timeline"]');
    const prefContactEl = form.querySelector('#preferred-contact') || form.querySelector('select[name="preferred_contact"]');

    const firstName = firstNameEl ? sanitizeInput(firstNameEl.value) : '';
    const lastName = lastNameEl ? sanitizeInput(lastNameEl.value) : '';
    const email = emailEl ? sanitizeInput(emailEl.value) : '';
    const projectType = projectTypeEl ? sanitizeInput(projectTypeEl.value) : '';
    const message = messageEl ? sanitizeInput(messageEl.value) : '';

    const phone = phoneEl ? sanitizeInput(phoneEl.value) : '';
    const secondaryPhone = secPhoneEl ? sanitizeInput(secPhoneEl.value) : '';
    const budget = budgetEl ? sanitizeInput(budgetEl.value) : '';
    const location = locationEl ? sanitizeInput(locationEl.value) : '';
    const timeline = timelineEl ? sanitizeInput(timelineEl.value) : '';
    const preferredContact = prefContactEl ? sanitizeInput(prefContactEl.value) : '';

    // 2. Validate Inputs
    if (!firstName || !email || !projectType || !message) {
      if (window.FormeToast) {
        window.FormeToast.error('Incomplete Form', 'Please fill in all required fields.');
      } else {
        alert('Please fill in all required fields.');
      }
      return;
    }

    if (!isValidEmail(email)) {
      if (window.FormeToast) {
        window.FormeToast.error('Invalid Email', 'Please enter a valid email address.');
      } else {
        alert('Please enter a valid email address.');
      }
      return;
    }

    // 3. UI Loading State
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.style.opacity = '0.7';
      submitBtn.innerHTML = 'Sending...';
    }

    try {
      // 4. Generate Timestamps & Lead Record
      const timestamps = generateTimestamps();
      const fullName = `${firstName} ${lastName}`.trim();

      // Read existing ERP store to calculate unique Lead ID
      let existingLeads = [];
      try {
        const rawStore = localStorage.getItem('forme_erp_store');
        if (rawStore) existingLeads = JSON.parse(rawStore).leads || [];
      } catch (e) {}

      const leadId = generateLeadId(existingLeads);

      const leadRecord = {
        id: leadId,
        name: fullName,
        first_name: firstName,
        last_name: lastName,
        email: email,
        phone: phone || 'N/A',
        secondary_phone: secondaryPhone || 'N/A',
        type: projectType,
        budget: budget ? (parseFloat(budget) || budget) : 0,
        location: location || 'N/A',
        timeline: timeline || 'N/A',
        preferred_contact: preferredContact || 'Email',
        notes: message,
        source: 'Website',
        status: 'NEW',
        date: timestamps.date,
        time: timestamps.time,
        timestamp: timestamps.timestamp,
        followup: timestamps.followup
      };

      // 5. Save to ERP & Submit to Google Sheets asynchronously with resilient error handling
      const erpSaved = saveLeadToERP(leadRecord);

      let sheetsResult = { success: false };
      if (window.GoogleSheetsService) {
        try {
          sheetsResult = await window.GoogleSheetsService.submit(leadRecord);
        } catch (sheetsErr) {
          console.warn('Google Sheets Submission Exception:', sheetsErr);
        }
      }

      // 6. Success Handling
      if (erpSaved || sheetsResult.success) {
        if (window.FormeToast) {
          window.FormeToast.success(
            '✓ Message submitted successfully!',
            'Thank you for contacting Forme Studio. We will get back to you within 2 business days.',
            4000
          );
        }

        // Form Reset
        form.reset();
        
        // Remove any custom error styling if added
        form.querySelectorAll('.error-input').forEach(el => el.classList.remove('error-input'));

      } else {
        throw new Error('Storage and API save failed');
      }

    } catch (err) {
      console.error('Lead Submission Error:', err);
      if (window.FormeToast) {
        window.FormeToast.error(
          'Unable to submit.',
          'Please check your connection and try again.'
        );
      } else {
        alert('Unable to submit. Please try again.');
      }
    } finally {
      // Restore Button State
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.style.opacity = '1';
        submitBtn.innerHTML = originalBtnContent;
      }
    }
  }

  // Public Interface
  window.LeadService = {
    submitContactForm: handleContactSubmit,
    generateTimestamps: generateTimestamps,
    generateLeadId: generateLeadId,
    sanitizeInput: sanitizeInput,
    saveLeadToERP: saveLeadToERP
  };

})(window);

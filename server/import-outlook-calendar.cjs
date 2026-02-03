/**
 * Outlook Calendar Import Script
 *
 * This script imports calendar events from Outlook exports (CSV or ICS)
 * and creates conversation records linked to matching firms.
 *
 * Usage:
 *   node import-outlook-calendar.cjs <path-to-export-file>
 *
 * Supported formats:
 *   - CSV export from Outlook
 *   - ICS file
 */

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const crypto = require('crypto');

// Database connection
const dbPath = path.join(__dirname, 'vc-crm.db');
const db = new Database(dbPath);

// Get all firms for matching
const firms = db.prepare('SELECT id, name FROM firms').all();
const contacts = db.prepare('SELECT id, name, email, firm_id FROM contacts').all();

// Create lookup maps
const firmNameMap = new Map();
firms.forEach(f => {
  // Store lowercase versions for fuzzy matching
  firmNameMap.set(f.name.toLowerCase(), f);
  // Also store simplified versions (remove common suffixes)
  const simplified = f.name.toLowerCase()
    .replace(/\s*\(.*\)$/, '') // Remove parenthetical suffixes like "(Greenfield)"
    .replace(/\s+ventures?$/i, '')
    .replace(/\s+capital$/i, '')
    .replace(/\s+partners?$/i, '')
    .trim();
  if (!firmNameMap.has(simplified)) {
    firmNameMap.set(simplified, f);
  }
});

const contactEmailMap = new Map();
contacts.forEach(c => {
  if (c.email) {
    contactEmailMap.set(c.email.toLowerCase(), c);
  }
});

/**
 * Try to match a calendar event to a firm
 */
function matchToFirm(subject, location, body, attendees) {
  const textToSearch = [subject, location, body, attendees].filter(Boolean).join(' ').toLowerCase();

  let bestMatch = null;
  let bestScore = 0;

  for (const firm of firms) {
    const firmNameLower = firm.name.toLowerCase();
    const firmSimplified = firmNameLower
      .replace(/\s*\(.*\)$/, '')
      .replace(/\s+ventures?$/i, '')
      .replace(/\s+capital$/i, '')
      .replace(/\s+partners?$/i, '')
      .trim();

    // Direct name match
    if (textToSearch.includes(firmNameLower)) {
      if (firmNameLower.length > bestScore) {
        bestMatch = firm;
        bestScore = firmNameLower.length;
      }
    }
    // Simplified name match
    else if (firmSimplified.length > 3 && textToSearch.includes(firmSimplified)) {
      if (firmSimplified.length > bestScore) {
        bestMatch = firm;
        bestScore = firmSimplified.length;
      }
    }
  }

  return bestMatch;
}

/**
 * Try to match attendees to contacts
 */
function matchToContact(attendees, firmId) {
  if (!attendees) return null;

  const emails = attendees.toLowerCase().match(/[\w.-]+@[\w.-]+\.\w+/g) || [];

  for (const email of emails) {
    const contact = contactEmailMap.get(email);
    if (contact && (!firmId || contact.firm_id === firmId)) {
      return contact;
    }
  }

  return null;
}

/**
 * Parse CSV file (Outlook export format)
 */
function parseCSV(content) {
  const lines = content.split(/\r?\n/);
  if (lines.length < 2) return [];

  // Parse header
  const header = parseCSVLine(lines[0]);
  const events = [];

  // Find relevant columns
  const subjectIdx = header.findIndex(h => h.toLowerCase().includes('subject'));
  const startIdx = header.findIndex(h => h.toLowerCase().includes('start date'));
  const locationIdx = header.findIndex(h => h.toLowerCase().includes('location'));
  const bodyIdx = header.findIndex(h => h.toLowerCase().includes('description') || h.toLowerCase().includes('body'));
  const attendeesIdx = header.findIndex(h => h.toLowerCase().includes('attendees') || h.toLowerCase().includes('required'));
  const categoriesIdx = header.findIndex(h => h.toLowerCase().includes('categories'));

  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;

    const values = parseCSVLine(lines[i]);
    const event = {
      subject: values[subjectIdx] || '',
      date: values[startIdx] || '',
      location: locationIdx >= 0 ? values[locationIdx] : '',
      body: bodyIdx >= 0 ? values[bodyIdx] : '',
      attendees: attendeesIdx >= 0 ? values[attendeesIdx] : '',
      categories: categoriesIdx >= 0 ? values[categoriesIdx] : ''
    };

    if (event.subject) {
      events.push(event);
    }
  }

  return events;
}

/**
 * Parse a single CSV line handling quoted fields
 */
function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  result.push(current.trim());
  return result;
}

/**
 * Parse ICS file
 */
function parseICS(content) {
  const events = [];
  const eventBlocks = content.split('BEGIN:VEVENT');

  for (let i = 1; i < eventBlocks.length; i++) {
    const block = eventBlocks[i];
    const event = {
      subject: extractICSField(block, 'SUMMARY'),
      date: extractICSField(block, 'DTSTART'),
      location: extractICSField(block, 'LOCATION'),
      body: extractICSField(block, 'DESCRIPTION'),
      attendees: extractAllICSAttendees(block)
    };

    if (event.subject) {
      events.push(event);
    }
  }

  return events;
}

/**
 * Extract a field from ICS block
 */
function extractICSField(block, fieldName) {
  const regex = new RegExp(`^${fieldName}[^:]*:(.*)`, 'mi');
  const match = block.match(regex);
  if (match) {
    return match[1]
      .replace(/\\n/g, '\n')
      .replace(/\\,/g, ',')
      .replace(/\\;/g, ';')
      .trim();
  }
  return '';
}

/**
 * Extract all attendees from ICS block
 */
function extractAllICSAttendees(block) {
  const attendees = [];
  const regex = /ATTENDEE[^:]*:(?:mailto:)?([^\r\n]+)/gi;
  let match;
  while ((match = regex.exec(block)) !== null) {
    attendees.push(match[1]);
  }
  return attendees.join('; ');
}

/**
 * Parse date string to ISO format
 */
function parseDate(dateStr) {
  if (!dateStr) return new Date().toISOString();

  // ICS format: 20240115T100000Z
  if (/^\d{8}T\d{6}/.test(dateStr)) {
    const year = dateStr.substr(0, 4);
    const month = dateStr.substr(4, 2);
    const day = dateStr.substr(6, 2);
    const hour = dateStr.substr(9, 2);
    const minute = dateStr.substr(11, 2);
    return new Date(`${year}-${month}-${day}T${hour}:${minute}:00`).toISOString();
  }

  // Try standard date parsing
  const parsed = new Date(dateStr);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString();
  }

  return new Date().toISOString();
}

/**
 * Determine conversation type based on event details
 */
function determineType(event) {
  const text = [event.subject, event.location, event.body].join(' ').toLowerCase();

  if (text.includes('call') || text.includes('phone')) return 'Call';
  if (text.includes('zoom') || text.includes('teams') || text.includes('meet') || text.includes('video')) return 'Video Call';
  if (text.includes('coffee') || text.includes('lunch') || text.includes('dinner') || text.includes('office')) return 'Meeting';
  if (text.includes('email')) return 'Email';

  return 'Meeting';
}

/**
 * Main import function
 */
function importCalendar(filePath) {
  console.log(`\nImporting calendar from: ${filePath}\n`);

  if (!fs.existsSync(filePath)) {
    console.error('Error: File not found');
    process.exit(1);
  }

  const content = fs.readFileSync(filePath, 'utf-8');
  const ext = path.extname(filePath).toLowerCase();

  let events;
  if (ext === '.csv') {
    events = parseCSV(content);
  } else if (ext === '.ics') {
    events = parseICS(content);
  } else {
    console.error('Error: Unsupported file format. Use .csv or .ics');
    process.exit(1);
  }

  console.log(`Found ${events.length} calendar events\n`);

  const matched = [];
  const unmatched = [];

  // Get default user for conversation records
  const defaultUser = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
  const userId = defaultUser?.id || null;

  // Prepare insert statement
  const insertConversation = db.prepare(`
    INSERT INTO conversations (id, firm_id, contact_id, user_id, type, date, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  for (const event of events) {
    const firm = matchToFirm(event.subject, event.location, event.body, event.attendees);

    if (firm) {
      const contact = matchToContact(event.attendees, firm.id);
      const type = determineType(event);
      const date = parseDate(event.date);
      const notes = [
        event.subject,
        event.location ? `Location: ${event.location}` : '',
        event.attendees ? `Attendees: ${event.attendees}` : '',
        event.body ? `\n${event.body}` : ''
      ].filter(Boolean).join('\n');

      matched.push({
        event,
        firm,
        contact,
        type,
        date,
        notes
      });
    } else {
      unmatched.push(event);
    }
  }

  console.log(`Matched ${matched.length} events to firms`);
  console.log(`Unmatched ${unmatched.length} events\n`);

  if (matched.length > 0) {
    console.log('=== MATCHED EVENTS ===\n');
    matched.forEach((m, i) => {
      console.log(`${i + 1}. "${m.event.subject}"`);
      console.log(`   -> ${m.firm.name}${m.contact ? ` (Contact: ${m.contact.name})` : ''}`);
      console.log(`   Date: ${m.date.split('T')[0]}, Type: ${m.type}`);
      console.log('');
    });

    // Ask for confirmation before importing
    console.log('\n--- DRY RUN MODE ---');
    console.log('To actually import these records, run with --import flag:');
    console.log(`  node import-outlook-calendar.cjs "${filePath}" --import`);

    if (process.argv.includes('--import')) {
      console.log('\n=== IMPORTING RECORDS ===\n');

      let imported = 0;
      for (const m of matched) {
        try {
          const id = crypto.randomUUID();
          insertConversation.run(
            id,
            m.firm.id,
            m.contact?.id || null,
            userId,
            m.type,
            m.date,
            m.notes
          );
          imported++;
          console.log(`✓ Imported: ${m.event.subject} -> ${m.firm.name}`);
        } catch (err) {
          console.error(`✗ Failed: ${m.event.subject} - ${err.message}`);
        }
      }

      console.log(`\n=== IMPORT COMPLETE: ${imported}/${matched.length} records ===`);
    }
  }

  if (unmatched.length > 0) {
    console.log('\n=== UNMATCHED EVENTS (no firm found) ===\n');
    unmatched.slice(0, 20).forEach((e, i) => {
      console.log(`${i + 1}. "${e.subject}" (${e.date})`);
    });
    if (unmatched.length > 20) {
      console.log(`... and ${unmatched.length - 20} more`);
    }
  }
}

// Run if called directly
if (require.main === module) {
  const filePath = process.argv[2];

  if (!filePath) {
    console.log(`
Outlook Calendar Import Script
==============================

Usage:
  node import-outlook-calendar.cjs <path-to-file>           # Dry run (preview matches)
  node import-outlook-calendar.cjs <path-to-file> --import  # Actually import records

Supported formats:
  - CSV export from Outlook
  - ICS calendar file

Example:
  node import-outlook-calendar.cjs ~/Downloads/calendar.csv
  node import-outlook-calendar.cjs ~/Downloads/calendar.ics --import
`);
    process.exit(0);
  }

  importCalendar(filePath);
}

module.exports = { importCalendar, matchToFirm };

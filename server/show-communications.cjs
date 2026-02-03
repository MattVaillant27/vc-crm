const Database = require("better-sqlite3");
const db = new Database("./vc-crm.db");

const conversations = db.prepare(`
  SELECT c.*, f.name as firm_name
  FROM conversations c
  JOIN firms f ON c.firm_id = f.id
  ORDER BY f.name, c.date DESC
`).all();

const byFirm = {};
conversations.forEach(c => {
  if (!byFirm[c.firm_name]) byFirm[c.firm_name] = [];
  byFirm[c.firm_name].push(c);
});

console.log("=== ALL COMMUNICATIONS BY FIRM (" + conversations.length + " total) ===\n");

Object.keys(byFirm).sort().forEach(firm => {
  console.log("\n" + firm + " (" + byFirm[firm].length + " communications):");
  console.log("-".repeat(50));
  byFirm[firm].forEach(c => {
    const date = c.date ? c.date.split("T")[0] : "No date";
    console.log("  " + date + " | " + c.type.padEnd(12) + " | " + (c.notes || "").substring(0, 50) + "...");
  });
});

const byType = {};
conversations.forEach(c => {
  byType[c.type] = (byType[c.type] || 0) + 1;
});
console.log("\n\n=== SUMMARY BY TYPE ===");
Object.keys(byType).forEach(type => {
  console.log(type + ": " + byType[type]);
});

// Paste into a Google Sheet (Extensions > Apps Script), deploy as a Web app, access "Anyone".
// Use the /exec address as the shared sync URL. Keep it private: anyone who has it can write rows.
function doPost(e) {
  var d = JSON.parse(e.postData.contents), type = d.type || 'tasks', items = d.items || d.tasks || [];
  var ss = SpreadsheetApp.getActiveSpreadsheet(), name = 'Sync ' + type;
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    items.forEach(function (it) {
      var row = [String(it.id), new Date(), safe(it.title || it.goal || ''), safe(JSON.stringify(it))];
      var hit = sh.getRange('A:A').createTextFinder(String(it.id)).matchEntireCell(true).findNext();
      if (hit) sh.getRange(hit.getRow(), 1, 1, 4).setValues([row]); else sh.appendRow(row);
    });
  } finally { lock.releaseLock(); }
  return ContentService.createTextOutput(JSON.stringify({ ok: true, upserted: items.length })).setMimeType(ContentService.MimeType.JSON);
}
function safe(s) { s = String(s); return /^[=+\-@]/.test(s) ? "'" + s : s; }
